import React, { useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useGetProductsQuery } from '../../redux/api/productApiSlice';
import { useGetCategoryByIdQuery } from '../../redux/api/categoryApiSlice';
import { useGetDealsQuery } from '../../redux/api/dealApiSlice';
import ProductCard from '../../components/Product/ProductCard';
import { FaFilter, FaSort, FaTimes, FaShoppingBag } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';

const CategoryPage = () => {
  const { categoryId } = useParams();
  const [sortOption, setSortOption] = useState('newest');
  const [priceRange, setPriceRange] = useState([0, Infinity]);
  const [selectedPriceRange, setSelectedPriceRange] = useState('all');
  const [pageNumber, setPageNumber] = useState(1);

  const { data: category, isLoading: categoryLoading } = useGetCategoryByIdQuery(categoryId);
  const { 
    data: productsData, 
    isLoading: productsLoading, 
    error: productsError 
  } = useGetProductsQuery({ 
    pageNumber,
    category: categoryId,
    sort: sortOption,
    minPrice: priceRange[0],
    maxPrice: priceRange[1]
  });
  const { data: deals = [] } = useGetDealsQuery({ active: true });

  const { products = [], page = 1, pages = 1 } = productsData || {};

  // Map productId to deal for quick lookup
  const productDeals = useMemo(() => {
    const map = {};
    deals.forEach(deal => {
      deal.products.forEach(p => {
        map[p._id] = deal;
      });
    });
    return map;
  }, [deals]);

  const priceRanges = [
    { label: 'All Prices', value: 'all', min: 0, max: Infinity },
    { label: 'Under $100', value: 'under-100', min: 0, max: 100 },
    { label: '$100 - $500', value: '100-500', min: 100, max: 500 },
    { label: '$500 - $1000', value: '500-1000', min: 500, max: 1000 },
    { label: '$1000 - $5000', value: '1000-5000', min: 1000, max: 5000 },
    { label: 'Over $5000', value: 'over-5000', min: 5000, max: Infinity }
  ];

  const handleSortChange = (option) => {
    setSortOption(option);
    setPageNumber(1);
  };

  const handlePriceRangeChange = (range) => {
    setSelectedPriceRange(range.value);
    if (range.value === 'all') {
      setPriceRange([0, Infinity]);
    } else {
      setPriceRange([range.min, range.max]);
    }
    setPageNumber(1);
  };

  const clearFilters = () => {
    setSortOption('newest');
    setSelectedPriceRange('all');
    setPriceRange([0, Infinity]);
    setPageNumber(1);
  };

  if (categoryLoading || productsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"
        />
      </div>
    );
  }

  if (productsError) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center min-h-screen"
      >
        <div className="text-center p-8 bg-red-50 rounded-xl">
          <FaTimes className="text-red-500 text-4xl mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error loading products</h2>
          <p className="text-red-500">{productsError.message}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="container mx-auto px-4 py-8"
    >
      {/* Category Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="relative bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl p-8 mb-8 shadow-lg overflow-hidden"
      >
        {category?.image && (
          <div className="absolute inset-0 z-10">
            <img
              src={category.image}
              alt={category.name}
              className="w-full h-full object-cover opacity-75 group-hover:opacity-100 transition-opacity"
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/90 to-purple-600/90" />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold mb-4 text-white">{category?.title || category?.name}</h1>
          <p className="text-lg mb-6 opacity-90 break-words whitespace-pre-line max-w-full leading-relaxed">{category?.description}</p>
          <div className="flex items-center text-white/90">
            <FaShoppingBag className="mr-2" />
            <span>{category?.productCount} Products</span>
          </div>
        </div>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:w-1/4"
        >
          <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-800">Filters</h2>
              {(sortOption !== 'newest' || selectedPriceRange !== 'all') && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  <FaTimes />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price Range
                </label>
                <div className="space-y-2">
                  {priceRanges.map((range) => (
                    <motion.button
                      key={range.value}
                      whileHover={{ x: 5 }}
                      className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                        selectedPriceRange === range.value
                          ? 'bg-indigo-100 text-indigo-600'
                          : 'hover:bg-gray-100'
                      }`}
                      onClick={() => handlePriceRangeChange(range)}
                    >
                      {range.label}
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="lg:w-3/4"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-800">
              {products.length} Products
            </h2>
            <div className="flex items-center gap-4">
              <select
                className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-white"
                value={sortOption}
                onChange={(e) => handleSortChange(e.target.value)}
              >
                <option value="newest">Newest First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} deal={productDeals[product._id]} />
            ))}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex justify-center mt-8">
              <div className="flex space-x-2">
                <button
                  onClick={() => setPageNumber(page - 1)}
                  disabled={page === 1}
                  className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                >
                  Previous
                </button>
                <span className="px-4 py-2 border rounded-lg">
                  Page {page} of {pages}
                </span>
                <button
                  onClick={() => setPageNumber(page + 1)}
                  disabled={page === pages}
                  className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
};

export default CategoryPage; 