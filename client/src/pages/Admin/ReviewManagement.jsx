import React, { useState } from 'react';
import { useGetAllProductsQuery, useModerateReviewMutation } from '../../redux/api/productApiSlice';
import { FaStar, FaRegStar, FaCheck, FaEye, FaEyeSlash, FaTrash, FaFilter, FaSort } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader';
import FullscreenModal from '../../components/Product/FullScreenModal';

const ReviewManagement = () => {
  const [selectedProduct, setSelectedProduct] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [fullscreenIndex, setFullscreenIndex] = useState(null);
  const [selectedReview, setSelectedReview] = useState(null);

  const { data: products, isLoading: productsLoading, refetch } = useGetAllProductsQuery();
  const [moderateReview] = useModerateReviewMutation();

  // Collect all reviews from all products
  const allReviews = products?.reduce((acc, product) => {
    const productReviews = product.reviews.map(review => ({
      ...review,
      productName: product.name,
      productId: product._id
    }));
    return [...acc, ...productReviews];
  }, []) || [];

  // Apply filters
  const filteredReviews = allReviews.filter(review => {
    const matchesProduct = selectedProduct ? review.productId === selectedProduct : true;
    const matchesRating = ratingFilter ? review.rating === Number(ratingFilter) : true;
    const matchesStatus = statusFilter ? review.isHidden === (statusFilter === 'hidden') : true;
    
    if (dateFilter) {
      const reviewDate = new Date(review.createdAt);
      const today = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          return reviewDate.toDateString() === today.toDateString();
        case 'week':
          filterDate.setDate(today.getDate() - 7);
          return reviewDate >= filterDate;
        case 'month':
          filterDate.setMonth(today.getMonth() - 1);
          return reviewDate >= filterDate;
        default:
          return true;
      }
    }
    
    return matchesProduct && matchesRating && matchesStatus;
  });

  // Apply sorting
  const sortedReviews = [...filteredReviews].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.createdAt) - new Date(a.createdAt);
      case 'oldest':
        return new Date(a.createdAt) - new Date(b.createdAt);
      case 'highest':
        return b.rating - a.rating;
      case 'lowest':
        return a.rating - b.rating;
      default:
        return 0;
    }
  });

  const handleModerate = async (review, action) => {
    try {
      await moderateReview({
        productId: review.productId,
        reviewId: review._id,
        action
      }).unwrap();
      
      // Refetch products to update the UI
      await refetch();
      
      toast.success(`Review ${action}ed successfully`);
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to moderate review');
    }
  };

  const openFullscreen = (review, index) => {
    setSelectedReview(review);
    setFullscreenIndex(index);
  };

  const closeFullscreen = () => {
    setFullscreenIndex(null);
    setSelectedReview(null);
  };

  if (productsLoading) return <Loader />;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-gray-800">Review Management</h1>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <FaFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Products</option>
              {products?.map(product => (
                <option key={product._id} value={product._id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <FaStar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Ratings</option>
              {[5, 4, 3, 2, 1].map(rating => (
                <option key={rating} value={rating}>
                  {rating} Stars
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <FaEye className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Status</option>
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>

          <div className="relative">
            <FaSort className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Time</option>
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
            </select>
          </div>

          <div className="relative">
            <FaSort className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rating</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Review</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedReviews.map((review) => (
                <tr key={review._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{review.productName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{review.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <span key={i}>
                          {i < review.rating ? <FaStar /> : <FaRegStar />}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 max-w-md truncate">{review.comment}</div>
                    {review.images && review.images.length > 0 && (
                      <div className="mt-2 flex space-x-2">
                        {review.images.slice(0, 3).map((image, index) => (
                          <img
                            key={index}
                            src={image.url}
                            alt={`Review image ${index + 1}`}
                            className="h-10 w-10 rounded object-cover cursor-pointer"
                            onClick={() => openFullscreen(review, index)}
                          />
                        ))}
                        {review.images.length > 3 && (
                          <div className="h-10 w-10 rounded bg-gray-100 flex items-center justify-center text-sm text-gray-500">
                            +{review.images.length - 3}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      review.isHidden
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {review.isHidden ? 'Hidden' : 'Visible'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex space-x-2">
                      {review.isHidden ? (
                        <button
                          onClick={() => handleModerate(review, 'approve')}
                          className="text-green-600 hover:text-green-900"
                          title="Approve Review"
                        >
                          <FaCheck />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleModerate(review, 'hide')}
                          className="text-yellow-600 hover:text-yellow-900"
                          title="Hide Review"
                        >
                          <FaEyeSlash />
                        </button>
                      )}
                      <button
                        onClick={() => handleModerate(review, 'delete')}
                        className="text-red-600 hover:text-red-900"
                        title="Delete Review"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fullscreen Image Modal */}
      {fullscreenIndex !== null && selectedReview && (
        <FullscreenModal
          images={selectedReview.images}
          currentIndex={fullscreenIndex}
          onClose={closeFullscreen}
        />
      )}
    </div>
  );
};

export default ReviewManagement; 