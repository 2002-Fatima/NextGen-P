import asyncHandler from "../middlewares/asyncHandler.js";
import Product from "../models/productModel.js";
import User from "../models/userModel.js";

const addProduct = asyncHandler(async (req, res) => {
  try {
    const { name, description, price, category, countInStock, brand, images } = req.body;

    // Validation
    switch (true) {
      case !name:
        return res.status(400).json({ error: "Name is required" });
      case !brand:
        return res.status(400).json({ error: "Brand is required" });
      case !description:
        return res.status(400).json({ error: "Description is required" });
      case !price:
        return res.status(400).json({ error: "Price is required" });
      case !category:
        return res.status(400).json({ error: "Category is required" });
      case !countInStock:
        return res.status(400).json({ error: "Stock count is required" });
      case !images || images.length === 0:
        return res.status(400).json({ error: "At least one image is required" });
    }

    // Ensure first image is marked as main
    const processedImages = images.map((img, index) => ({
      ...img,
      isMain: index === 0
    }));

    // Create new product
    const product = new Product({
      name,
      description,
      price: Number(price),
      category,
      countInStock: Number(countInStock),
      brand,
      image: processedImages[0].url, // Keep for backward compatibility
      images: processedImages
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(400).json({ error: error.message });
  }
});

const updateProductDetails = asyncHandler(async (req, res) => {
  try {
    const { name, description, price, category, brand, images } = req.body;

    // Validation
    switch (true) {
      case !name:
        return res.json({ error: "Name is required" });
      case !brand:
        return res.json({ error: "Brand is required" });
      case !description:
        return res.json({ error: "Description is required" });
      case !price:
        return res.json({ error: "Price is required" });
      case !category:
        return res.json({ error: "Category is required" });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    // If new images are provided, update them
    if (images && images.length > 0) {
      // Ensure first image is marked as main
      let processedImages = images;

      // If no image is marked as main, fallback to first
      const hasMain = images.some(img => img.isMain);
      if (!hasMain && images.length > 0) {
        processedImages = images.map((img, i) => ({
          ...img,
          isMain: i === 0
        }));
      }

      // Save to product
      product.images = processedImages;
      product.image = processedImages.find(img => img.isMain)?.url || processedImages[0]?.url;

      // Optional : check if one than more images are marked as main
      const mainImages = images.filter(img => img.isMain);
      if (mainImages.length > 1) {
        return res.status(400).json({ error: "Only one image can be marked as main." });
      }

    }


    // Update other fields
    product.name = name;
    product.description = description;
    product.price = Number(price);
    product.category = category;
    product.brand = brand;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    console.error(error);
    res.status(400).json(error.message);
  }
});

const removeProduct = asyncHandler(async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

const fetchProducts = asyncHandler(async (req, res) => {
  try {
    const pageSize = 12;
    const page = Number(req.query.pageNumber) || 1;

    // Search keyword
    const keyword = req.query.keyword
      ? {
        $or: [
          { name: { $regex: req.query.keyword, $options: "i" } },
          { description: { $regex: req.query.keyword, $options: "i" } }
        ]
      }
      : {};

    // Category filter
    const categoryFilter = req.query.category && req.query.category !== ''
      ? { category: req.query.category }
      : {};

    // Price range filter
    const priceFilter = {};
    if (req.query.minPrice) {
      priceFilter.price = { ...priceFilter.price, $gte: Number(req.query.minPrice) };
    }
    if (req.query.maxPrice) {
      priceFilter.price = { ...priceFilter.price, $lte: Number(req.query.maxPrice) };
    }

    // Sort options
    let sortOption = { createdAt: -1 }; // Default: newest first
    if (req.query.sort) {
      switch (req.query.sort) {
        case 'price-low':
          sortOption = { price: 1 };
          break;
        case 'price-high':
          sortOption = { price: -1 };
          break;
        case 'rating':
          sortOption = { rating: -1 };
          break;
        case 'newest':
        default:
          sortOption = { createdAt: -1 };
          break;
      }
    }

    // Build the query
    const query = {
      ...keyword,
      ...categoryFilter,
      ...priceFilter
    };

    // Get total count and products
    const count = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name')
      .sort(sortOption)
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      hasMore: page * pageSize < count
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      error: "Server Error",
      message: error.message
    });
  }
});

const fetchProductById = asyncHandler(async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name');
    if (product) {
      return res.json(product);
    } else {
      res.status(404);
      throw new Error("Product not found");
    }
  } catch (error) {
    console.error(error);
    res.status(404).json({ error: "Product not found" });
  }
});

const fetchAllProducts = asyncHandler(async (req, res) => {
  try {
    const products = await Product.find({})
      .populate("category")
      .sort({ createdAt: -1 });

    if (!products || products.length === 0) {
      return res.status(200).json([]);
    }

    res.json(products);
  } catch (error) {
    console.error('Error fetching all products:', error);
    res.status(500).json({
      error: "Server Error",
      message: error.message
    });
  }
});

const addProductReview = asyncHandler(async (req, res) => {
  try {
    const { rating, comment, images = [] } = req.body;
    const product = await Product.findById(req.params.productId);
    const user = req.user;

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    // Check if user has already reviewed this product
    const existingReview = product.reviews.find(
      (r) => r.user.toString() === user._id.toString()
    );

    if (existingReview) {
      res.status(400);
      throw new Error("You have already reviewed this product");
    }

    // Verify purchase (optional - implement based on your order system)
    const hasPurchased = true; // Replace with actual order verification logic
    const isVerifiedPurchase = hasPurchased;

    const review = {
      name: user.username,
      rating: Number(rating),
      comment,
      user: user._id,
      images,
      isVerifiedPurchase,
      orderId: null, // Add order ID if verification is implemented
    };

    product.reviews.push(review);
    product.updateRatingStats();
    await product.save();

    res.status(201).json({ 
      message: "Review added successfully",
      review
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(400).json({ error: error.message });
  }
});

const updateProductReview = asyncHandler(async (req, res) => {
  try {
    const { rating, comment, images } = req.body;
    const product = await Product.findById(req.params.productId);
    const user = req.user;

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const reviewIndex = product.reviews.findIndex(
      (r) => r.user.toString() === user._id.toString()
    );

    if (reviewIndex === -1) {
      res.status(404);
      throw new Error("Review not found");
    }

    const review = product.reviews[reviewIndex];
    
    // Update review fields
    review.rating = Number(rating);
    review.comment = comment;
    if (images) review.images = images;
    review.editedAt = new Date();
    review.editedBy = user._id;

    product.updateRatingStats();
    await product.save();

    res.json({ 
      message: "Review updated successfully",
      review
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(400).json({ error: error.message });
  }
});

const deleteProductReview = asyncHandler(async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    const user = req.user;

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const reviewIndex = product.reviews.findIndex(
      (r) => r.user.toString() === user._id.toString()
    );

    if (reviewIndex === -1) {
      res.status(404);
      throw new Error("Review not found");
    }

    // Remove the review
    product.reviews.splice(reviewIndex, 1);
    product.updateRatingStats();
    await product.save();

    res.json({ message: "Review deleted successfully" });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(400).json({ error: error.message });
  }
});

const getProductReviews = asyncHandler(async (req, res) => {
  try {
    const { page = 1, limit = 10, rating, sort = 'newest' } = req.query;

    const product = await Product.findById(req.params.productId).lean();
    if (!product) throw new Error("Product not found");

    let reviews = [...product.reviews];

    // Filter by rating
    if (rating) {
      reviews = reviews.filter(review => review.rating === Number(rating));
    }

    // Sort logic
    reviews.sort((a, b) => {
      switch (sort) {
        case 'helpful':
          const aScore = (a.helpfulVotes?.up || 0) - (a.helpfulVotes?.down || 0);
          const bScore = (b.helpfulVotes?.up || 0) - (b.helpfulVotes?.down || 0);
          return bScore - aScore;
        case 'oldest': return new Date(a.createdAt) - new Date(b.createdAt);
        case 'highest': return b.rating - a.rating;
        case 'lowest': return a.rating - b.rating;
        default: return new Date(b.createdAt) - new Date(a.createdAt); // newest
      }
    });

    // Pagination
    const start = (page - 1) * limit;
    const paginated = reviews.slice(start, start + Number(limit));

    // Populate user and editor usernames
    const userIds = reviews.map(r => r.user);
    const editorIds = reviews.map(r => r.editedBy).filter(Boolean);
    const allIds = [...new Set([...userIds, ...editorIds])];
    const users = await User.find({ _id: { $in: allIds } }).select('_id username');
    const userMap = Object.fromEntries(users.map(u => [u._id.toString(), u.username]));

    const hydrated = paginated.map(r => ({
      ...r,
      user: {
        _id: r.user,
        username: userMap[r.user?.toString()] || 'Deleted User',
      },
      editedBy: r.editedBy
        ? {
            _id: r.editedBy,
            username: userMap[r.editedBy?.toString()] || 'N/A',
          }
        : null,
      images: Array.isArray(r.images) ? r.images : [],
    }));

    // Rating Breakdown
    const ratingBreakdown = [1, 2, 3, 4, 5].reduce((acc, val) => {
      acc[val] = reviews.filter(r => r.rating === val).length;
      return acc;
    }, {});
    const averageRating = reviews.length
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.json({
      reviews: hydrated,
      totalReviews: reviews.length,
      currentPage: Number(page),
      totalPages: Math.ceil(reviews.length / limit),
      ratingBreakdown,
      averageRating: +averageRating.toFixed(1)
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(400).json({ error: error.message });
  }
});


const voteReviewHelpful = asyncHandler(async (req, res) => {
  try {
    const { vote } = req.body; // 'up' or 'down'
    const product = await Product.findById(req.params.productId);
    const user = req.user;

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const review = product.reviews.id(req.params.reviewId);
    if (!review) {
      res.status(404);
      throw new Error("Review not found");
    }

    // Check if user has already voted
    const existingVote = review.helpfulVoters.find(
      v => v.user.toString() === user._id.toString()
    );

    if (existingVote) {
      // Remove existing vote
      review.helpfulVoters = review.helpfulVoters.filter(
        v => v.user.toString() !== user._id.toString()
      );
      if (existingVote.vote === 'up') {
        review.helpfulVotes.up--;
      } else {
        review.helpfulVotes.down--;
      }
    }

    // Add new vote
    review.helpfulVoters.push({ user: user._id, vote });
    if (vote === 'up') {
      review.helpfulVotes.up++;
    } else {
      review.helpfulVotes.down++;
    }

    await product.save();

    res.json({ 
      message: "Vote recorded successfully",
      helpfulVotes: review.helpfulVotes
    });
  } catch (error) {
    console.error('Error voting on review:', error);
    res.status(400).json({ error: error.message });
  }
});

// Admin functions
const moderateReview = asyncHandler(async (req, res) => {
  try {
    const { action } = req.body; // 'approve', 'hide', 'delete'
    const product = await Product.findById(req.params.productId);
    
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const review = product.reviews.id(req.params.reviewId);
    if (!review) {
      res.status(404);
      throw new Error("Review not found");
    }

    switch (action) {
      case 'approve':
        review.isApproved = true;
        review.isHidden = false;
        break;
      case 'hide':
        review.isHidden = true;
        break;
      case 'delete':
        product.reviews = product.reviews.filter(
          r => r._id.toString() !== req.params.reviewId
        );
        break;
      default:
        throw new Error("Invalid action");
    }

    product.updateRatingStats();
    await product.save();

    res.json({ 
      message: `Review ${action}ed successfully`,
      review
    });
  } catch (error) {
    console.error('Error moderating review:', error);
    res.status(400).json({ error: error.message });
  }
});

const fetchTopProducts = asyncHandler(async (req, res) => {
  try {
    const products = await Product.find({}).sort({ rating: -1 }).limit(4);
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(400).json(error.message);
  }
});

const fetchNewProducts = asyncHandler(async (req, res) => {
  try {
    const products = await Product.find().sort({ _id: -1 }).limit(5);
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(400).json(error.message);
  }
});

const filterProducts = asyncHandler(async (req, res) => {
  try {
    const { checked, radio } = req.body;

    let args = {};
    if (checked.length > 0) args.category = checked;
    if (radio.length) args.price = { $gte: radio[0], $lte: radio[1] };

    const products = await Product.find(args);
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
});

// @desc    Search products
// @route   GET /api/products/search
// @access  Public
const searchProducts = asyncHandler(async (req, res) => {
  const { query, category, minPrice, maxPrice, sort, page = 1, limit = 10 } = req.query;

  // Build search query
  const searchQuery = {};

  // Text search
  if (query) {
    searchQuery.$or = [
      { name: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { brand: { $regex: query, $options: 'i' } }
    ];
  }

  // Category filter
  if (category) {
    searchQuery.category = category;
  }

  // Price range filter
  if (minPrice || maxPrice) {
    searchQuery.price = {};
    if (minPrice) searchQuery.price.$gte = Number(minPrice);
    if (maxPrice) searchQuery.price.$lte = Number(maxPrice);
  }

  // Build sort options
  let sortOptions = { createdAt: -1 }; // Default sort by newest
  if (sort) {
    switch (sort) {
      case 'price_asc':
        sortOptions = { price: 1 };
        break;
      case 'price_desc':
        sortOptions = { price: -1 };
        break;
      case 'rating':
        sortOptions = { rating: -1 };
        break;
      case 'name':
        sortOptions = { name: 1 };
        break;
      default:
        sortOptions = { createdAt: -1 };
    }
  }

  // Execute search with pagination
  const skip = (page - 1) * limit;

  const products = await Product.find(searchQuery)
    .sort(sortOptions)
    .skip(skip)
    .limit(limit)
    .populate('category', 'name');

  // Get total count for pagination
  const total = await Product.countDocuments(searchQuery);

  // Get categories for filters
  const categories = await Product.distinct('category');

  res.json({
    products,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
    categories
  });
});

export {
  addProduct,
  updateProductDetails,
  removeProduct,
  fetchProducts,
  fetchProductById,
  fetchAllProducts,
  addProductReview,
  updateProductReview,
  deleteProductReview,
  getProductReviews,
  voteReviewHelpful,
  moderateReview,
  fetchTopProducts,
  fetchNewProducts,
  filterProducts,
  searchProducts,
};
