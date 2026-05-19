import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { FaStar, FaRegStar, FaThumbsUp, FaThumbsDown, FaEdit, FaTrash, FaCheck, FaTimes, FaCamera } from 'react-icons/fa';
import { useGetProductReviewsQuery, useCreateReviewMutation, useUpdateReviewMutation, useDeleteReviewMutation, useVoteReviewHelpfulMutation } from '../../redux/api/productApiSlice';
import { toast } from 'react-toastify';
import ImageUploader from '../Admin/ImageUploader';
import FullscreenModal from './FullScreenModal';

const ReviewSection = ({ productId }) => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [isEditing, setIsEditing] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [images, setImages] = useState([]);
  const [hoverRating, setHoverRating] = useState(0);
  const [fullscreenIndex, setFullscreenIndex] = useState(null);

  const openFullscreen = (index) => {
    setFullscreenIndex(index);
  };

  const closeFullscreen = () => {
    setFullscreenIndex(null);
  };

  const { data: reviewData, isLoading, error } = useGetProductReviewsQuery({
    productId,
    page,
    limit: 10,
    rating: activeTab !== 'all' ? Number(activeTab) : undefined,
    sort: sortBy,
  });

  // Filter out hidden reviews
  const visibleReviews = reviewData?.reviews.filter(review => !review.isHidden) || [];
  const totalReviews = reviewData?.totalReviews || 0;
  const ratingBreakdown = reviewData?.ratingBreakdown || {};
  const averageRating = reviewData?.averageRating || 0;

  const [createReview] = useCreateReviewMutation();
  const [updateReview] = useUpdateReviewMutation();
  const [deleteReview] = useDeleteReviewMutation();
  const [voteReviewHelpful] = useVoteReviewHelpfulMutation();

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      toast.error('Please select a rating');
      return;
    }
    if (!comment.trim()) {
      toast.error('Please write a review');
      return;
    }

    try {
      const reviewData = {
        rating,
        comment,
        images,
      };

      if (isEditing && editingReview) {
        await updateReview({
          productId,
          reviewId: editingReview._id,
          data: reviewData,
        }).unwrap();
        toast.success('Review updated successfully');
      } else {
        await createReview({
          productId,
          data: reviewData,
        }).unwrap();
        toast.success('Review added successfully');
      }

      // Reset form
      setRating(0);
      setComment('');
      setImages([]);
      setIsEditing(false);
      setEditingReview(null);
    } catch (error) {
      toast.error(error?.data?.message || 'Something went wrong');
    }
  };

  const handleEditReview = (review) => {
    setIsEditing(true);
    setEditingReview(review);
    setRating(review.rating);
    setComment(review.comment);
    setImages(review.images || []);
  };

  const handleDeleteReview = async (reviewId) => {
    if (window.confirm('Are you sure you want to delete this review?')) {
      try {
        await deleteReview({ productId, reviewId }).unwrap();
        toast.success('Review deleted successfully');
      } catch (error) {
        toast.error(error?.data?.message || 'Failed to delete review');
      }
    }
  };

  const handleVoteHelpful = async (reviewId, vote) => {
    try {
      await voteReviewHelpful({
        productId,
        reviewId,
        vote,
      }).unwrap();
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to record vote');
    }
  };

  const renderRatingBreakdown = () => {
    if (!reviewData?.ratingBreakdown) return null;

    const { ratingBreakdown, averageRating } = reviewData;
    const total = Object.values(ratingBreakdown).reduce((a, b) => a + b, 0);

    return (
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <div className="flex items-center mb-4">
          <div className="text-4xl font-bold text-gray-900">{averageRating.toFixed(1)}</div>
          <div className="ml-4">
            <div className="flex text-yellow-400">
              {[...Array(5)].map((_, i) => (
                <span key={i}>
                  {i < Math.floor(averageRating) ? <FaStar /> : <FaRegStar />}
                </span>
              ))}
            </div>
            <div className="text-sm text-gray-600">{total} reviews</div>
          </div>
        </div>

        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((star) => (
            <div key={star} className="flex items-center">
              <div className="w-12 text-sm text-gray-600">{star} stars</div>
              <div className="flex-1 h-2 mx-4 bg-gray-200 rounded-full">
                <div
                  className="h-2 bg-yellow-400 rounded-full"
                  style={{
                    width: `${(ratingBreakdown[star] / total) * 100}%`,
                  }}
                />
              </div>
              <div className="w-12 text-sm text-gray-600">
                {ratingBreakdown[star]}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderReviewForm = () => {
    if (!userInfo) {
      return (
        <div className="bg-white rounded-lg p-6 shadow-sm text-center">
          <p className="text-gray-600">
            Please{' '}
            <button
              onClick={() => navigate('/login')}
              className="text-indigo-600 hover:underline"
            >
              sign in
            </button>{' '}
            to write a review
          </p>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4">
          {isEditing ? 'Edit Your Review' : 'Write a Review'}
        </h3>
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rating
            </label>
            <div className="flex space-x-2">
              {[...Array(5)].map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className="text-2xl transition-transform hover:scale-110"
                  onMouseEnter={() => setHoverRating(i + 1)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(i + 1)}
                >
                  {i < (hoverRating || rating) ? (
                    <FaStar className="text-yellow-400" />
                  ) : (
                    <FaRegStar className="text-gray-300" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Review
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              rows="4"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Images (Optional)
            </label>
            <ImageUploader
              images={images}
              onChange={setImages}
              maxFiles={5}
            />
          </div>

          <div className="flex justify-end space-x-4">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditingReview(null);
                  setRating(0);
                  setComment('');
                  setImages([]);
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              {isEditing ? 'Update Review' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const renderReviews = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg p-6 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error loading reviews. Please try again later.
        </div>
      );
    }

    if (!visibleReviews.length) {
      return (
        <div className="bg-white rounded-lg p-6 shadow-sm text-center">
          <p className="text-gray-600">No reviews yet</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {visibleReviews.map((review) => (
          <motion.div
            key={review._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg p-6 shadow-sm"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-semibold">{review.name}</span>
                  {review.isVerifiedPurchase && (
                    <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                      Verified Purchase
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <span key={i}>
                        {i < review.rating ? <FaStar /> : <FaRegStar />}
                      </span>
                    ))}
                  </div>
                  <span>•</span>
                  <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                  {review.editedAt && (
                    <>
                      <span>•</span>
                      <span className="text-gray-400">(Edited)</span>
                    </>
                  )}
                </div>
              </div>
              {userInfo && userInfo._id === review.user._id && (
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEditReview(review)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={() => handleDeleteReview(review._id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <FaTrash />
                  </button>
                </div>
              )}
            </div>

            <p className="text-gray-700 mb-4">{review.comment}</p>

            {review.images && review.images.length > 0 && (
              <div className="grid grid-cols-5 gap-4 mb-4">
                {review.images.map((image, index) => (
                  <img
                    key={index}
                    src={image.url}
                    alt={image.alt || `Review image ${index + 1}`}
                    className="rounded-lg object-cover w-full h-48 cursor-zoom-in"
                    onClick={() => openFullscreen(index)}
                  />
                ))}
                {fullscreenIndex !== null && (
                  <FullscreenModal
                    images={review.images}
                    currentIndex={fullscreenIndex}
                    onClose={closeFullscreen}
                  />
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-gray-500">
                Was this review helpful?
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleVoteHelpful(review._id, 'up')}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-full ${review.helpfulVoters?.some(
                    (v) => v.user === userInfo?._id && v.vote === 'up'
                  )
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  <FaThumbsUp />
                  <span>{review.helpfulVotes?.up || 0}</span>
                </button>
                <button
                  onClick={() => handleVoteHelpful(review._id, 'down')}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-full ${review.helpfulVoters?.some(
                    (v) => v.user === userInfo?._id && v.vote === 'down'
                  )
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  <FaThumbsDown />
                  <span>{review.helpfulVotes?.down || 0}</span>
                </button>
              </div>
            </div>
          </motion.div>
        ))}

        {/* Pagination */}
        {reviewData.totalPages > 1 && (
          <div className="flex justify-center space-x-2 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 border rounded-lg disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2">
              Page {page} of {reviewData.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(reviewData.totalPages, p + 1))}
              disabled={page === reviewData.totalPages}
              className="px-4 py-2 border rounded-lg disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Rating Breakdown */}
      {renderRatingBreakdown()}

      {/* Review Form */}
      {renderReviewForm()}

      {/* Reviews List */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-lg ${activeTab === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              All Reviews
            </button>
            {[5, 4, 3, 2, 1].map((star) => (
              <button
                key={star}
                onClick={() => setActiveTab(star.toString())}
                className={`px-4 py-2 rounded-lg ${activeTab === star.toString()
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
              >
                {star} Stars
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>

        {renderReviews()}
      </div>
    </div>
  );
};

export default ReviewSection; 