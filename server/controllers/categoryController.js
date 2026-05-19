import Category from "../models/categoryModel.js";
import Product from "../models/productModel.js";
import asyncHandler from "../middlewares/asyncHandler.js";
import slugify from "slugify";

const createCategory = asyncHandler(async (req, res) => {
  try {
    const { name, title, description, image, parent, order, metaTitle, metaDescription } = req.body;

    if (!name || !title || !description) {
      return res.status(400).json({ error: "Name, title and description are required" });
    }

    const existingCategory = await Category.findOne({ name });

    if (existingCategory) {
      return res.status(400).json({ error: "Category already exists" });
    }

    const category = await new Category({
      name,
      title,
      description,
      image,
      parent,
      order,
      metaTitle,
      metaDescription,
      slug: slugify(name, { lower: true }),
    }).save();

    res.status(201).json(category);
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: error.message });
  }
});

const updateCategory = asyncHandler(async (req, res) => {
  try {
    const { name, title, description, image, parent, order, metaTitle, metaDescription } = req.body;
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Check if new name already exists (excluding current category)
    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({ name });
      if (existingCategory) {
        return res.status(400).json({ error: "Category name already exists" });
      }
    }

    // Update fields
    category.name = name || category.name;
    category.title = title || category.title;
    category.description = description || category.description;
    category.image = image || category.image;
    category.parent = parent || category.parent;
    category.order = order !== undefined ? order : category.order;
    category.metaTitle = metaTitle || category.metaTitle;
    category.metaDescription = metaDescription || category.metaDescription;

    // Update slug if name changed
    if (name && name !== category.name) {
      category.slug = slugify(name, { lower: true });
    }

    const updatedCategory = await category.save();
    res.json(updatedCategory);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

const removeCategory = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Check for subcategories
    const hasSubcategories = await Category.exists({ parent: category._id });
    if (hasSubcategories) {
      return res.status(400).json({
        error: "Cannot delete category with subcategories. Please delete subcategories first.",
      });
    }

    // Check for products
    const hasProducts = await Product.exists({ category: category._id });
    if (hasProducts) {
      return res.status(400).json({
        error: "Cannot delete category with products. Please remove or reassign products first.",
      });
    }

    // ✅ Proper deletion
    await Category.findByIdAndDelete(id);

    res.json({ message: "Category removed successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

const listCategory = asyncHandler(async (req, res) => {
  try {
    const categories = await Category.find({})
      .sort({ order: 1, name: 1 })
      .populate("parent", "name");

    // Get product count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const count = await Product.countDocuments({ category: category._id });
        return {
          ...category.toObject(),
          productCount: count
        };
      })
    );

    res.json(categoriesWithCount);
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: error.message });
  }
});

const readCategory = asyncHandler(async (req, res) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate("parent", "name");

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Get product count
    const productCount = await Product.countDocuments({ category: category._id });
    const categoryWithCount = {
      ...category.toObject(),
      productCount
    };

    res.json(categoryWithCount);
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: error.message });
  }
});

const getCategoryBySlug = asyncHandler(async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug })
      .populate("parent", "name");

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Get product count
    const productCount = await Product.countDocuments({ category: category._id });
    const categoryWithCount = {
      ...category.toObject(),
      productCount
    };

    res.json(categoryWithCount);
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: error.message });
  }
});

const getCategoryTree = asyncHandler(async (req, res) => {
  try {
    const categories = await Category.find({})
      .sort({ order: 1, name: 1 })
      .populate("parent", "name");

    // Get product count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const count = await Product.countDocuments({ category: category._id });
        return {
          ...category.toObject(),
          productCount: count
        };
      })
    );

    // Build tree structure
    const buildTree = (items, parentId = null) => {
      return items
        .filter(item => item.parent?._id?.toString() === parentId?.toString())
        .map(item => ({
          ...item,
          children: buildTree(items, item._id)
        }));
    };

    const categoryTree = buildTree(categoriesWithCount);
    res.json(categoryTree);
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: error.message });
  }
});

export {
  createCategory,
  updateCategory,
  removeCategory,
  listCategory,
  readCategory,
  getCategoryBySlug,
  getCategoryTree,
};
