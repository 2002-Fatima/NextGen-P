import React from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { removeFromCart, decreaseCart, addToCart } from '../redux/features/cart/cartSlice';
import { FaTrash, FaMinus, FaPlus, FaTag, FaFire } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useCurrency } from '../contexts/CurrencyContext';

const getDealBadge = (dealType) => {
  if (dealType === 'hot') return { text: 'Hot Deal', color: 'bg-red-500' };
  if (dealType === 'daily') return { text: 'Deal of the Day', color: 'bg-indigo-600' };
  if (dealType === 'sale') return { text: 'Sale', color: 'bg-green-600' };
  return null;
};

const CartItem = ({ item }) => {
  const dispatch = useDispatch();
  const { formatPrice, convertPrice, selectedCurrency } = useCurrency();

  const handleRemoveFromCart = () => {
    dispatch(removeFromCart(item));
    toast.success('Item removed from cart');
  };

  const handleDecreaseCart = () => {
    if (item.qty > 1) {
      dispatch(decreaseCart(item));
      toast.info('Quantity decreased');
    }
  };

  const handleIncreaseCart = () => {
    if (item.qty < item.countInStock) {
      dispatch(addToCart(item));
      toast.info('Quantity increased');
    } else {
      toast.error('Maximum stock reached');
    }
  };

  // Check if item has deal information
  const hasDeal = item.salePrice && item.salePrice !== item.price;
  const badge = hasDeal ? getDealBadge(item.dealType) : null;
  const itemPrice = hasDeal ? convertPrice(item.salePrice, 'USD', selectedCurrency) : convertPrice(item.price, 'USD', selectedCurrency);
  const totalPrice = itemPrice * item.qty;

  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300">
      <div className="flex items-center space-x-4">
        <Link to={`/product/${item._id}`} className="relative group">
          <img
            src={item?.image}
            alt={item?.name}
            className="w-20 h-20 object-cover rounded transition-transform duration-300 group-hover:scale-105"
          />
          {item.countInStock <= 5 && item.countInStock > 0 && (
            <span className="absolute top-0 right-0 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">
              Only {item.countInStock} left
            </span>
          )}
          {hasDeal && badge && (
            <span className={`absolute top-0 left-0 text-white text-xs px-2 py-1 rounded-full ${badge.color}`}>
              {item.dealType === 'hot' ? <FaFire className="inline mr-1" /> : <FaTag className="inline mr-1" />}
              {badge.text}
            </span>
          )}
        </Link>
        <div>
          <Link to={`/product/${item._id}`}>
            <h3 className="text-lg font-semibold text-gray-800 hover:text-blue-600 transition-colors">
              {item?.name}
            </h3>
          </Link>
          <p className="text-sm text-gray-500">{item?.category?.name}</p>
          <p className="text-sm text-gray-500">Stock: {item.countInStock}</p>
        </div>
      </div>

      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2">
          <button
            onClick={handleDecreaseCart}
            disabled={item.qty <= 1}
            className={`p-2 rounded-full transition-colors ${
              item.qty <= 1
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
            <FaMinus />
          </button>
          <span className="w-8 text-center font-medium">{item?.qty}</span>
          <button
            onClick={handleIncreaseCart}
            disabled={item.qty >= item.countInStock}
            className={`p-2 rounded-full transition-colors ${
              item.qty >= item.countInStock
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
            <FaPlus />
          </button>
        </div>

        <div className="text-right">
          <p className="text-lg font-semibold text-gray-800">
            {formatPrice(totalPrice)}
          </p>
          <div className="text-sm text-gray-500">
            {hasDeal ? (
              <div>
                <span className="text-green-600 font-medium">{formatPrice(itemPrice)} each</span>
                <span className="text-gray-400 line-through ml-2">{formatPrice(item.price)}</span>
              </div>
            ) : (
              <span>{formatPrice(itemPrice)} each</span>
            )}
          </div>
        </div>

        <button
          onClick={handleRemoveFromCart}
          className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
          title="Remove item"
        >
          <FaTrash />
        </button>
      </div>
    </div>
  );
};

export default CartItem; 