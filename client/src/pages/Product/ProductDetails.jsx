import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useGetProductDetailsQuery, useCreateReviewMutation } from '../../redux/api/productApiSlice';
import { useGetDealsQuery } from '../../redux/api/dealApiSlice';
import { addToCart } from '../../redux/features/cart/cartSlice';
import { addToFavorites, removeFromFavorites } from '../../redux/features/favorites/favoriteSlice';
import { FaStar, FaRegStar, FaShoppingCart, FaHeart, FaRegHeart, FaArrowLeft, FaUser, FaCalendarAlt, FaShare, FaRegBookmark, FaBookmark, FaTag, FaFire } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import Loader from '../../components/Loader';
import { toast } from 'react-toastify';
import ImageCarousel from '../../components/Product/ImageCarousel';
import FullscreenModal from '../../components/Product/FullScreenModal';
import ReviewSection from '../../components/Product/ReviewSection';
import RecommendedProducts from '../../components/Product/RecommendedProducts';
import { getCartItemWithDeal } from '../../Utils/cartUtils';
import { useCurrency } from '../../contexts/CurrencyContext';

const getDiscountedPrice = (product, deal) => {
  if (!deal) return product.price;
  if (deal.discountType === 'percent') {
    return (product.price * (1 - deal.discountValue / 100)).toFixed(2);
  } else {
    return (product.price - deal.discountValue).toFixed(2);
  }
};

const getDealBadge = (deal) => {
  if (!deal) return null;
  if (deal.type === 'hot') return { text: 'Hot Deal', color: 'bg-red-500' };
  if (deal.type === 'daily') return { text: 'Deal of the Day', color: 'bg-indigo-600' };
  if (deal.type === 'sale') return { text: 'Sale', color: 'bg-green-600' };
  return null;
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const favorites = useSelector((state) => state.favorites);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [fullscreenIndex, setFullscreenIndex] = useState(null);
  const { formatPrice, convertPrice, selectedCurrency } = useCurrency();

  const openFullscreen = (index) => setFullscreenIndex(index);
  const closeFullscreen = () => setFullscreenIndex(null);

  const { data: product, isLoading, error, refetch } = useGetProductDetailsQuery(id, "name");
  const { data: deals = [] } = useGetDealsQuery({ active: true });
  const [createReview, { isLoading: loadingReview }] = useCreateReviewMutation();

  const isInWishlist = favorites.some((item) => item._id === product?._id);

  // Find active deal for this product
  const activeDeal = useMemo(() => {
    if (!product || !deals.length) return null;
    return deals.find(deal => 
      deal.products.some(p => p._id === product._id)
    );
  }, [product, deals]);

  // Calculate prices in selected currency
  const discountedPrice = activeDeal ? convertPrice(Number(getDiscountedPrice(product, activeDeal)), 'USD', selectedCurrency) : convertPrice(product?.price || 0, 'USD', selectedCurrency);
  const originalPrice = convertPrice(product?.price || 0, 'USD', selectedCurrency);
  const badge = getDealBadge(activeDeal);
  const showDeal = !!activeDeal;

  const handleAddToCart = () => {
    const cartItem = getCartItemWithDeal(product, activeDeal, quantity);
    // Ensure cartItem prices are in selectedCurrency
    cartItem.price = convertPrice(cartItem.salePrice || cartItem.price, 'USD', selectedCurrency);
    cartItem.originalPrice = convertPrice(product.price, 'USD', selectedCurrency);
    dispatch(addToCart(cartItem));
    toast.success('Added to cart!', {
      position: "bottom-right",
      autoClose: 2000,
      hideProgressBar: true,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  };

  const handleWishlistToggle = () => {
    if (isInWishlist) {
      dispatch(removeFromFavorites(product));
      toast.success('Removed from wishlist', {
        position: "bottom-right",
        autoClose: 2000,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } else {
      dispatch(addToFavorites(product));
      toast.success('Added to wishlist', {
        position: "bottom-right",
        autoClose: 2000,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  const handleImageClick = () => {
    setIsImageZoomed(!isImageZoomed);
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (isLoading) return <Loader />;
  if (error) return <div className="text-red-500 text-center">Error loading product</div>;
  if (!product) return <div className="text-center">Product not found</div>;

  // Prefer full image array
  let allImages = Array.isArray(product?.images) ? [...product.images] : [];

  // If no images found, fallback to old field
  if (allImages.length === 0 && product?.image) {
    allImages = [{ url: product.image, isMain: true }];
  }

  // Sort so main image (if any) appears first
  allImages.sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="container mx-auto px-4 py-8"
    >
      {/* Back Button */}
      <motion.button
        whileHover={{ x: -5 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleBack}
        className="flex items-center gap-2 text-indigo-600 hover:text-indigo-600 mb-8 transition-colors"
      >
        <FaArrowLeft />
        <span>Back to Previous Page</span>
      </motion.button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image Gallery */}
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <ImageCarousel images={allImages} mainImage={allImages.find(img => img.isMain)} onOpenFullscreen={openFullscreen} />
          {fullscreenIndex !== null && (
            <FullscreenModal
              images={allImages}
              currentIndex={fullscreenIndex}
              onClose={closeFullscreen}
            />
          )}
        </motion.div>

        {/* Product Information */}
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="space-y-6"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{product.name}</h1>
            <p className="text-gray-600 mt-2">{product.brand}</p>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex text-yellow-400">
              {[...Array(5)].map((_, i) => (
                <span key={i}>
                  {i < Math.floor(product.rating) ? (
                    <FaStar />
                  ) : (
                    <FaRegStar />
                  )}
                </span>
              ))}
            </div>
            <span className="text-gray-600">
              ({product.numReviews} reviews)
            </span>
            <span className="text-green-600 font-medium">
              {product.countInStock > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
          </div>

          {/* Deal Badge */}
          {showDeal && badge && (
            <div className="inline-block">
              <div className={`text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 ${badge.color}`}>
                {activeDeal.type === 'hot' ? <FaFire className="text-xs" /> : <FaTag className="text-xs" />}
                <span>{badge.text}</span>
                <span className="ml-2 bg-white/20 px-2 py-0.5 rounded text-xs font-bold">
                  {activeDeal.discountType === 'percent' ? `${activeDeal.discountValue}% OFF` : `-$${activeDeal.discountValue}`}
                </span>
              </div>
            </div>
          )}

          {/* Price Display */}
          <div className="flex items-center space-x-3">
            <span className="text-3xl font-bold text-indigo-600">
              {formatPrice(discountedPrice)}
            </span>
            {showDeal && (
              <span className="text-xl text-gray-400 line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              {['description', 'details'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'description' && (
                <p className="text-gray-700 leading-relaxed">{product.description}</p>
              )}
              {activeTab === 'details' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <span className="text-gray-600">Category:</span>
                    <span className="ml-2 font-medium">{product.category?.name || product.category}</span>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <span className="text-gray-600">Brand:</span>
                    <span className="ml-2 font-medium">{product.brand}</span>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <span className="text-gray-600">Stock:</span>
                    <span className="ml-2 font-medium">{product.countInStock} items</span>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Quantity:</span>
              <div className="flex items-center border rounded-xl overflow-hidden">
                <motion.button
                  whileHover={{ backgroundColor: '#f3f4f6' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100"
                >
                  -
                </motion.button>
                <span className="px-4 py-2 border-x">{quantity}</span>
                <motion.button
                  whileHover={{ backgroundColor: '#f3f4f6' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setQuantity(Math.min(product.countInStock, quantity + 1))}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100"
                >
                  +
                </motion.button>
              </div>
            </div>

            <div className="flex space-x-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAddToCart}
                disabled={product.countInStock === 0}
                className={`flex-1 flex items-center justify-center space-x-2 py-3 px-6 rounded-xl ${product.countInStock === 0
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
              >
                <FaShoppingCart />
                <span>Add to Cart</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleWishlistToggle}
                className={`flex items-center justify-center space-x-2 py-3 px-6 rounded-xl border ${isInWishlist
                  ? 'border-red-500 text-red-500 hover:bg-red-50'
                  : 'border-gray-300 hover:bg-gray-100'}`}
              >
                {isInWishlist ? <FaBookmark /> : <FaRegBookmark />}
                <span>Wishlist</span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Reviews Section */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-12 border-t pt-8"
      >
        <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>
        <ReviewSection productId={id} />
      </motion.div>

      {/* Recommended Products */}
      {product && (
        <RecommendedProducts currentProduct={product} />
      )}
    </motion.div>
  );
};

export default ProductDetails; 