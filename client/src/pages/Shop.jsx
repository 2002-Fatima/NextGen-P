import React from 'react';
import { Link } from 'react-router-dom';
import { useGetCategoriesQuery } from '../redux/api/categoryApiSlice';
import { useGetProductsQuery } from '../redux/api/productApiSlice';
import { motion } from 'framer-motion';
import { FaArrowRight, FaShoppingBag } from 'react-icons/fa';

const Shop = () => {
  const { data: categories, isLoading: categoriesLoading } = useGetCategoriesQuery();
  const { data: featuredProducts } = useGetProductsQuery({ 
    pageNumber: 1,
    sort: 'rating',
    limit: 6
  });

  if (categoriesLoading) {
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="container mx-auto px-4 py-8"
    >
      {/* Hero Section */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="relative bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl p-8 mb-12 shadow-lg overflow-hidden"
      >
        <div className="absolute inset-0 bg-grid-white/10" />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold mb-4 text-white">Shop by Category</h1>
          <p className="text-lg mb-6 opacity-90">Discover our wide range of products</p>
        </div>
      </motion.div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {categories?.map((category) => (
          <Link
            key={category._id}
            to={`/category/${category._id}`}
            className="group"
          >
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white rounded-2xl shadow-lg overflow-hidden"
            >
              <div className="relative h-48">
                {category.image ? (
                  <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover opacity-75 group-hover:opacity-100 transition-opacity"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center">
                    <FaShoppingBag className="text-white text-4xl opacity-75" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="text-xl font-semibold text-white mb-2">{category.title || category.name}</h3>
                  <p className="text-white/80 text-sm mb-2 line-clamp-2">{category.description}</p>
                  <div className="flex items-center text-white/90 text-sm">
                    <FaShoppingBag className="mr-2" />
                    <span>{category.productCount} Products</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </Link>
        ))}
      </div>

      {/* Featured Products Section */}
      {featuredProducts?.products?.length > 0 && (
        <div className="mb-12">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-800">Featured Products</h2>
            <Link
              to="/products"
              className="text-indigo-600 hover:text-indigo-700 flex items-center gap-2"
            >
              View All
              <FaArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.products.map((product) => (
              <motion.div
                key={product._id}
                whileHover={{ y: -5 }}
                className="bg-white rounded-2xl shadow-lg overflow-hidden"
              >
                <Link to={`/product/${product._id}`}>
                  <div className="relative h-48">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2">{product.name}</h3>
                    <p className="text-gray-600 mb-2 line-clamp-2">{product.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-xl font-bold text-indigo-600">${product.price}</span>
                      <span className="text-sm text-gray-500">{product.rating} ★</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Shop;