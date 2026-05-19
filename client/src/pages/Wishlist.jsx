import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaHeart, FaShoppingCart, FaTrash, FaTag, FaFire } from 'react-icons/fa';
import { addToCart } from '../redux/features/cart/cartSlice';
import { removeFromFavorites } from '../redux/features/favorites/favoriteSlice';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import { useCurrency } from '../contexts/CurrencyContext';
import { getCartItemWithDeal } from '../Utils/cartUtils';
import { useGetDealsQuery } from '../redux/api/dealApiSlice';

const Wishlist = () => {
  const dispatch = useDispatch();
  const favorites = useSelector((state) => state.favorites);
  const [isLoading, setIsLoading] = React.useState(true);
  const { formatPrice, convertPrice, selectedCurrency } = useCurrency();
  const { data: deals = [] } = useGetDealsQuery({ active: true });
  // Map productId to deal for quick lookup
  const productDeals = React.useMemo(() => {
    const map = {};
    deals.forEach(deal => {
      deal.products.forEach(p => {
        map[p._id] = deal;
      });
    });
    return map;
  }, [deals]);

  useEffect(() => {
    // Simulate loading state
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleRemoveFromWishlist = (product) => {
    dispatch(removeFromFavorites(product));
    toast.success('Removed from wishlist', {
      position: "bottom-right",
      autoClose: 2000,
      hideProgressBar: true,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  };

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

  const handleAddToCart = (product) => {
    const deal = productDeals[product._id] || null;
    const cartItem = getCartItemWithDeal(product, deal, 1);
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

  if (isLoading) {
    return <Loader />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="container mx-auto px-4 py-8"
    >
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-800">My Wishlist</h1>
        <span className="text-gray-600">
          {favorites.length} {favorites.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {favorites.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-12"
        >
          <div className="text-center">
            <FaHeart className="mx-auto h-12 w-12 text-gray-400"/>
          </div>
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            Your wishlist is empty
          </h2>
          <p className="text-gray-600 mb-6">
            Start adding products to your wishlist to save them for later
          </p>
          <Link
            to="/shop"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Continue Shopping
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {favorites.map((product) => {
              const deal = productDeals[product._id] || null;
              const discountedPrice = deal ? convertPrice(Number(getDiscountedPrice(product, deal)), 'USD', selectedCurrency) : convertPrice(product.price, 'USD', selectedCurrency);
              const originalPrice = convertPrice(product.price, 'USD', selectedCurrency);
              const badge = getDealBadge(deal);
              const showDeal = !!deal;
              return (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden group hover:shadow-xl transition-all duration-300"
                >
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    {/* Deal Badge */}
                    {showDeal && badge && (
                      <div className={`absolute top-4 left-4 z-10`}>
                        <div className={`text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg flex items-center gap-1 ${badge.color}`}>
                          {deal.type === 'hot' ? <FaFire className="text-xs" /> : <FaTag className="text-xs" />}
                          <span>{badge.text}</span>
                          <span className="ml-2 bg-white/20 px-2 py-0.5 rounded text-xs font-bold">
                            {deal.discountType === 'percent' ? `${deal.discountValue}% OFF` : `-$${deal.discountValue}`}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center gap-4 transition-opacity duration-300">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleAddToCart(product)}
                        className="bg-white text-indigo-600 p-3 rounded-full hover:bg-indigo-600 hover:text-white transition-colors duration-300 shadow-lg"
                        title="Add to Cart"
                      >
                        <FaShoppingCart className="text-lg" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleRemoveFromWishlist(product)}
                        className="bg-white text-red-600 p-3 rounded-full hover:bg-red-600 hover:text-white transition-colors duration-300 shadow-lg"
                        title="Remove from Wishlist"
                      >
                        <FaTrash className="text-lg" />
                      </motion.button>
                    </div>
                  </div>

                  <div className="p-6">
                    <Link to={`/product/${product._id}`}>
                      <h3 className="text-lg font-semibold text-gray-800 hover:text-indigo-600 transition-colors duration-300 mb-2">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="text-sm text-gray-600 mb-3">{product.brand}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-indigo-600">
                        {showDeal ? formatPrice(discountedPrice) : formatPrice(originalPrice)}
                      </span>
                      {showDeal && (
                        <span className="text-lg text-gray-400 line-through ml-2">
                          {formatPrice(originalPrice)}
                        </span>
                      )}
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          product.countInStock > 0
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {product.countInStock > 0 ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};

export default Wishlist; 