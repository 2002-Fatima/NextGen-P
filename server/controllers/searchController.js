import asyncHandler from "../middlewares/asyncHandler.js";
import Product from "../models/productModel.js";
import Category from "../models/categoryModel.js";
import User from "../models/userModel.js";

// @desc    Search products with filters & pagination
// @route   GET /api/search/products
// @access  Public
const searchProducts = asyncHandler(async (req, res) => {
  const {
    query,
    category,
    minPrice,
    maxPrice,
    page = 1,
    limit = 12,
  } = req.query;

  const skip = (Number(page) - 1) * Number(limit);
  const cleanedQuery = query?.trim().toLowerCase();

  try {
    let products = [];
    let total = 0;

    // 🛑 If no query, return nothing (this is a strict search)
    if (!cleanedQuery || cleanedQuery.length < 2) {
      return res.json({
        products: [],
        total: 0,
        page,
        pages: 0,
        categories: [],
      });
    }

    // 🔍 Build clean search filter — only by name and brand
    function escapeRegex(text) {
      return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    
    const safeQuery = escapeRegex(query);
    const regex = new RegExp(`\\b${safeQuery}`, 'i');
    

    const filters = {
      $or: [
        { name: { $regex: regex } },
        { brand: { $regex: regex } },
      ],
    };

    // Optional filters
    if (category) filters.category = category;
    if (minPrice || maxPrice) {
      filters.price = {};
      if (minPrice) filters.price.$gte = Number(minPrice);
      if (maxPrice) filters.price.$lte = Number(maxPrice);
    }

    // 🧠 Query the DB strictly
    const matched = await Product.find(filters)
      .populate('category', 'name')
      .lean();

    // 🔽 Sort matches: those that START with the query appear first
    const sorted = matched.sort((a, b) => {
      const aStart = a.name?.toLowerCase().startsWith(cleanedQuery) ? -1 : 1;
      const bStart = b.name?.toLowerCase().startsWith(cleanedQuery) ? -1 : 1;
      return aStart - bStart;
    });

    total = sorted.length;
    products = sorted.slice(skip, skip + Number(limit));

    return res.json({
      products,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      categories: [], // not needed in strict mode
    });
  } catch (error) {
    console.error('[Search] Search exorcism failed:', error.message);
    res.status(500).json({ message: 'Search failed', error: error.message });
  }
});



// @desc    Get comprehensive search suggestions
// @route   GET /api/search/suggestions
// @access  Public
const getSearchSuggestions = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || q.length < 2) {
    return res.json({
      products: [],
      categories: [],
      brands: [],
      filters: []
    });
  }

  const searchTerm = q.toLowerCase();

  // Search products
  const products = await Product.find({
    $or: [
      { name: { $regex: searchTerm, $options: 'i' } },
      { brand: { $regex: searchTerm, $options: 'i' } },
      { description: { $regex: searchTerm, $options: 'i' } }
    ],
  })
    .select('name brand image price category rating numReviews')
    .populate('category', 'name')
    .limit(8);

  // Search categories
  const categories = await Category.find({
    isActive: true,
    $or: [
      { name: { $regex: searchTerm, $options: 'i' } },
      { title: { $regex: searchTerm, $options: 'i' } }
    ]
  })
    .select('name title slug productCount')
    .limit(5);

  // Get unique brands
  const brands = await Product.distinct('brand', {
    brand: { $regex: searchTerm, $options: 'i' }
  });

  // Generate filter suggestions
  const filters = [];

  // Price range filters
  if (searchTerm.includes('under') || searchTerm.includes('less')) {
    const priceMatch = searchTerm.match(/\$?(\d+)/);
    if (priceMatch) {
      filters.push({
        type: 'price',
        label: `Under $${priceMatch[1]}`,
        value: { maxPrice: priceMatch[1] }
      });
    }
  }

  // Category filters
  if (searchTerm.includes('in') || searchTerm.includes('category')) {
    categories.slice(0, 3).forEach(cat => {
      filters.push({
        type: 'category',
        label: `in ${cat.name}`,
        value: { category: cat._id }
      });
    });
  }

  // Rating filters
  if (searchTerm.includes('rated') || searchTerm.includes('star')) {
    const ratingMatch = searchTerm.match(/(\d+)\s*star/);
    if (ratingMatch) {
      filters.push({
        type: 'rating',
        label: `${ratingMatch[1]}+ stars`,
        value: { minRating: ratingMatch[1] }
      });
    }
  }

  res.json({
    products,
    categories,
    brands: brands.slice(0, 5),
    filters
  });
});

// @desc    Get user's search history
// @route   GET /api/search/history
// @access  Private
const getSearchHistory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('searchHistory');
  res.json(user.searchHistory || []);
});

// @desc    Save search term to user's history
// @route   POST /api/search/history
// @access  Private
const saveSearchTerm = asyncHandler(async (req, res) => {
  const { term } = req.body;

  if (!term) {
    res.status(400);
    throw new Error('Search term is required');
  }

  const user = await User.findById(req.user._id);

  if (!user.searchHistory.includes(term)) {
    user.searchHistory.unshift(term);
    user.searchHistory = user.searchHistory.slice(0, 10);
    await user.save();
  }

  res.json({ message: 'Search term saved' });
});

// @desc    Get popular search terms
// @route   GET /api/search/popular
// @access  Public
const getPopularSearches = asyncHandler(async (req, res) => {
  // This could be enhanced with analytics data
  // For now, return some common search terms
  const popularSearches = [
    'electronics',
    'clothing',
    'books',
    'home & garden',
    'sports',
    'beauty',
    'toys',
    'automotive'
  ];

  res.json(popularSearches);
});

// @desc    Get search analytics (for admin)
// @route   GET /api/search/analytics
// @access  Private (Admin)
const getSearchAnalytics = asyncHandler(async (req, res) => {
  // This would typically integrate with analytics service
  // For now, return basic stats
  const totalProducts = await Product.countDocuments();
  const totalCategories = await Category.countDocuments({ isActive: true });

  res.json({
    totalProducts,
    totalCategories,
    indexedFields: ['name', 'brand', 'description', 'category']
  });
});

export {
  searchProducts,
  getSearchSuggestions,
  getSearchHistory,
  saveSearchTerm,
  getPopularSearches,
  getSearchAnalytics,
};
