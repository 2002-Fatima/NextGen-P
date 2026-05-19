import { useEffect } from 'react';
import { useParams , useNavigate} from 'react-router-dom';
import { useGetOrderByIdQuery } from '../../redux/api/orderApiSlice';
import { motion} from 'framer-motion';
import { toast } from 'react-toastify';
import { FaSpinner , FaArrowLeft, FaTag, FaFire} from 'react-icons/fa';
import { format } from 'date-fns';
import { useCurrency } from '../../contexts/CurrencyContext';
import { getTaxRate } from '../../Utils/getTaxRate';

const getDealBadge = (dealType) => {
  if (dealType === 'hot') return { text: 'Hot Deal', color: 'bg-red-500' };
  if (dealType === 'daily') return { text: 'Deal of the Day', color: 'bg-indigo-600' };
  if (dealType === 'sale') return { text: 'Sale', color: 'bg-green-600' };
  return null;
};

const OrderDetails = () => {
  const navigate = useNavigate();
  const { id: orderId } = useParams();
  const { data: order, isLoading, error } = useGetOrderByIdQuery(orderId);
  const { formatPrice, convertPrice, selectedCurrency } = useCurrency();

  useEffect(() => {
    if (error) {
      toast.error(error?.data?.message || error.message);
    }
  }, [error]);
  const handleBack = () => {
    navigate(-1);
  };
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <FaSpinner className="animate-spin text-4xl text-blue-600" />
      </div>
    );
  }

  if (!order) {
    return <div className="text-center py-8">Order not found</div>;
  }

  const statusColor = {
    delivered: 'text-green-600',
    cancelled: 'text-red-600',
    pending: 'text-blue-600',
  };

  const paymentColor = {
    completed: 'text-green-600',
    failed: 'text-red-600',
    pending: 'text-yellow-600',
  };

  const taxRate = getTaxRate(order.shippingAddress?.country, order.currency);

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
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

      <h1 className="text-4xl font-bold text-gray-800 mb-10 text-center">Order Details</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Order Info */}
        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-5">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4 border-b pb-2">Order Summary</h2>
          <div className="space-y-3 text-sm text-gray-700">
            <div className="flex justify-between">
              <span>Order ID:</span>
              <span className="font-medium text-gray-900">{order._id}</span>
            </div>
            <div className="flex justify-between">
              <span>Order Date:</span>
              <span className="font-medium text-gray-900">{format(new Date(order.createdAt), 'MMM dd, yyyy HH:mm')}</span>
            </div>
            <div className="flex justify-between">
              <span>Status:</span>
              <span className={`font-semibold ${statusColor[order.orderStatus] || 'text-gray-600'}`}>
                {order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Payment Status:</span>
              <span className={`font-semibold ${paymentColor[order.paymentStatus] || 'text-gray-600'}`}>
                {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Shipping Info */}
        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-4">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4 border-b pb-2">Shipping Details</h2>
          <div className="text-sm text-gray-700 space-y-2">
            <p><span className="text-gray-500">Name:</span> <span className="font-medium text-gray-900">{order.shippingAddress.name}</span></p>
            <p><span className="text-gray-500">Email:</span> <span className="font-medium text-gray-900">{order.shippingAddress.email}</span></p>
            <p><span className="text-gray-500">Phone:</span> <span className="font-medium text-gray-900">{order.shippingAddress.phone}</span></p>
            <p><span className="text-gray-500">Address:</span> <span className="font-medium text-gray-900">{order.shippingAddress.address}, {order.shippingAddress.city}, {order.shippingAddress.postalCode}, {order.shippingAddress.country}</span></p>
            <p><span className="text-gray-500">Shipping Method:</span> <span className="font-medium text-gray-900">{order.shippingMethod}</span></p>
            {order.trackingNumber && (
              <p><span className="text-gray-500">Tracking Number:</span> <span className="font-medium text-gray-900">{order.trackingNumber}</span></p>
            )}
          </div>
        </div>

        {/* Order Items */}
        <div className="md:col-span-2 bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6 border-b pb-2">Items Ordered</h2>
          <div className="divide-y divide-gray-100">
            {order.orderItems.map((item) => {
              const hasDeal = item.dealId && item.originalPrice && item.price !== item.originalPrice;
              const badge = hasDeal ? getDealBadge(item.dealType) : null;
              
              const itemPrice = convertPrice(item.price, 'USD', selectedCurrency);
              const originalPrice = convertPrice(item.originalPrice, 'USD', selectedCurrency);
              
              return (
                <div key={item._id} className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-md" />
                      {hasDeal && badge && (
                        <span className={`absolute -top-1 -left-1 text-white text-xs px-1 py-0.5 rounded ${badge.color}`}>
                          {item.dealType === 'hot' ? <FaFire className="inline" /> : <FaTag className="inline" />}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-600">Qty: {item.qty}</p>
                      {hasDeal && (
                        <p className="text-xs text-green-600 font-medium">
                          {item.discountType === 'percent' ? `${item.discountValue}% OFF` : `-$${item.discountValue} OFF`}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatPrice(itemPrice * item.qty, selectedCurrency)}</p>
                    {hasDeal && (
                      <p className="text-xs text-gray-400 line-through">{formatPrice(originalPrice * item.qty, selectedCurrency)}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 pt-4 border-t text-sm text-gray-700 space-y-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-medium text-gray-900">{formatPrice(order.itemsPrice, selectedCurrency)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax{taxRate > 0 ? ` (${Math.round(taxRate * 100)}%)` : ''}</span>
              <span className="font-medium text-gray-900">{formatPrice(order.taxPrice, selectedCurrency)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="font-medium text-gray-900">{formatPrice(order.shippingPrice, selectedCurrency)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total</span>
              <span className="text-green-700">{formatPrice(order.totalPrice, selectedCurrency)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
