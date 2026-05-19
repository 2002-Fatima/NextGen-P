// src/components/Product/RecommendedProducts.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useGetAllProductsQuery } from '../../redux/api/productApiSlice';
import ProductCard from './ProductCard';
import { addToCart } from '../../redux/features/cart/cartSlice';
import { FaShoppingCart, FaEye } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import Loader from '../Loader';

const MAX_RECOMMENDED = 4;

const RecommendedProducts = ({ currentProduct }) => {
  const dispatch = useDispatch();
  const { data: products, isLoading } = useGetAllProductsQuery();

  if (isLoading) return <Loader />;
  if (!products || products.length === 0) return null;

  const currentCategory = String(currentProduct.category || '').toLowerCase();
  const currentBrand = String(currentProduct.brand || '').toLowerCase();

  // 1. Filter out current product
  const otherProducts = products.filter(p => p._id !== currentProduct._id);

  // 2. Score products based on similarity (brand + category match)
  const scoredProducts = otherProducts.map(p => {
    const categoryMatch = String(p.category || '').toLowerCase() === currentCategory;
    const brandMatch = String(p.brand || '').toLowerCase() === currentBrand;

    let score = 0;
    if (categoryMatch) score += 1;
    if (brandMatch) score += 2; // prioritize brand match more

    return { ...p, matchScore: score };
  });

  // 3. Sort by matchScore (highest first)
  const sortedRecommendations = scoredProducts
    .filter(p => p.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, MAX_RECOMMENDED);

  // 4. Fallback if not enough matches
  const fallbackProducts = scoredProducts
    .filter(p => p.matchScore === 0)
    .slice(0, MAX_RECOMMENDED - sortedRecommendations.length);

  const finalRecommendations = [...sortedRecommendations, ...fallbackProducts];

  const handleAddToCart = (product) => {
    dispatch(addToCart({ ...product, quantity: 1 }));
    toast.success('Added to cart!', {
      position: 'bottom-right',
      autoClose: 2000,
      hideProgressBar: true,
    });
  };

  return (
    <div className="mt-12 border-t pt-8">
      <h2 className="text-2xl font-bold mb-6">You May Also Like</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {finalRecommendations.map(product => (
          <motion.div
            key={product._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm overflow-hidden"
          >
            <ProductCard key={product._id} product={product} />
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default RecommendedProducts;
