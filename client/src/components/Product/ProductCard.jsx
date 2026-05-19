import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { FaShoppingCart, FaHeart, FaEye, FaRegHeart, FaStar, FaTag, FaFire } from 'react-icons/fa';
import { addToCart } from '../../redux/features/cart/cartSlice';
import { addToFavorites, removeFromFavorites } from '../../redux/features/favorites/favoriteSlice';
import { toast } from 'react-toastify';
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

const ProductCard = ({ product, deal }) => {
  const dispatch = useDispatch();
  const [isHovered, setIsHovered] = useState(false);
  const favorites = useSelector((state) => state.favorites);
  const isInWishlist = favorites.some((item) => item._id === product._id);
  const { formatPrice, convertPrice } = useCurrency();

  const handleAddToCart = () => {
    const cartItem = getCartItemWithDeal(product, deal, 1);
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

  // Deal logic
  const discountedPrice = deal ? getDiscountedPrice(product, deal) : null;
  const badge = getDealBadge(deal);
  const showDeal = !!deal;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="group relative bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Deal Badge */}
      {showDeal && badge && (
        <div className="absolute top-4 left-4 z-10">
          <div className={`text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg flex items-center gap-1 ${badge.color}`}>
            {deal.type === 'hot' ? <FaFire className="text-xs" /> : <FaTag className="text-xs" />}
            <span>{badge.text}</span>
            <span className="ml-2 bg-white/20 px-2 py-0.5 rounded text-xs font-bold">
              {deal.discountType === 'percent' ? `${deal.discountValue}% OFF` : `-$${deal.discountValue}`}
            </span>
          </div>
        </div>
      )}

      {/* Image Container */}
      <div className="relative h-72 overflow-hidden">
        <motion.img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        {/* Quick Actions Overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0 }}
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end justify-center gap-4 p-6 transition-opacity duration-300"
        >
          <motion.button
            whileHover={{ scale: 1.1, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleAddToCart}
            className="bg-white/90 backdrop-blur-sm text-indigo-600 p-3 rounded-full hover:bg-indigo-600 hover:text-white transition-all duration-300 shadow-lg"
            title="Add to Cart"
          >
            <FaShoppingCart className="text-lg" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleWishlistToggle}
            className={`p-3 rounded-full transition-all duration-300 shadow-lg backdrop-blur-sm ${
              isInWishlist
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-white/90 text-indigo-600 hover:bg-indigo-600 hover:text-white'
            }`}
            title={isInWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
          >
            {isInWishlist ? <FaHeart className="text-lg" /> : <FaRegHeart className="text-lg" />}
          </motion.button>
          <Link to={`/product/${product._id}`}>
            <motion.button
              whileHover={{ scale: 1.1, y: -5 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white/90 backdrop-blur-sm text-indigo-600 p-3 rounded-full hover:bg-indigo-600 hover:text-white transition-all duration-300 shadow-lg"
              title="View Details"
            >
              <FaEye className="text-lg" />
            </motion.button>
          </Link>
        </motion.div>
      </div>

      {/* Product Info */}
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div>
            <Link to={`/product/${product._id}`}>
              <h3 className="text-lg font-semibold text-gray-800 hover:text-indigo-600 transition-colors duration-300 line-clamp-2">
                {product.name}
              </h3>
            </Link>
            <p className="text-sm text-gray-500 mt-1">{product.brand}</p>
          </div>
          <div className="flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded-full">
            <FaStar className="text-yellow-400 text-sm" />
            <span className="text-sm font-medium text-indigo-600">{product.rating || 0}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-indigo-600">
                {showDeal
                  ? formatPrice(convertPrice(Number(discountedPrice), 'USD'))
                  : formatPrice(convertPrice(product.price, 'USD'))}
              </span>
              {showDeal && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(convertPrice(product.price, 'USD'))}
                </span>
              )}
              {!showDeal && product.originalPrice && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(convertPrice(product.originalPrice, 'USD'))}
                </span>
              )}
            </div>
            {product.countInStock > 0 && (
              <div className="mt-2">
                <div className="w-full bg-gray-100 rounded-full h-1.5">
                  <div
                    className="bg-gradient-to-r from-indigo-400 to-indigo-500 h-1.5 rounded-full"
                    style={{
                      width: `${(product.countInStock / product.totalStock) * 100}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {product.countInStock} left in stock
                </p>
              </div>
            )}
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm font-semibold ${
              product.countInStock > 0
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {product.countInStock > 0 ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard; 