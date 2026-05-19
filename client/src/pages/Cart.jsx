import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import CartItem from '../components/CartItem';
import { calculateCartTotals } from '../Utils/cartUtils';
import { useCurrency } from '../contexts/CurrencyContext';

const Cart = () => {
  const dispatch = useDispatch();
  const cart = useSelector((state) => state.cart);
  const { cartItems, shippingAddress, shippingMethod, selectedCurrency } = cart;
  const { formatPrice, convertPrice } = useCurrency();

  const { itemsPrice, taxPrice, taxRate, shippingPrice, totalPrice } = calculateCartTotals({
    cartItems,
    shippingAddress,
    shippingMethod,
    selectedCurrency,
  });

  return (
    <motion.div
      className="container mx-auto px-4 py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Shopping Cart</h1>

      {cartItems.length === 0 ? (
        <div className="text-center text-gray-600">
          Your cart is empty. <Link to="/shop" className="text-indigo-600 hover:underline">Go shopping</Link>.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {cartItems.map((item) => (
              <CartItem key={item._id} item={item} />
            ))}
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Order Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-700">
                <span>Items</span>
                <span>{formatPrice(convertPrice(itemsPrice, 'USD'))}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Tax{taxRate > 0 ? ` (${Math.round(taxRate * 100)}%)` : ''}</span>
                <span>{formatPrice(convertPrice(taxPrice, 'USD'))}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Shipping</span>
                <span>{formatPrice(convertPrice(shippingPrice, 'USD'))}</span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-lg text-gray-900">
                <span>Total</span>
                <span>{formatPrice(convertPrice(totalPrice, 'USD'))}</span>
              </div>
            </div>

            <Link
              to="/shipping"
              className="block w-full text-center bg-indigo-600 text-white mt-6 py-3 rounded-lg hover:bg-indigo-700 transition"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Cart;
