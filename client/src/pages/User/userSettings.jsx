import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUpdateProfileMutation } from '../../redux/api/authApiSlice';
import { useGetMyOrdersQuery } from '../../redux/api/orderApiSlice';
import { setCredentials, updateUserInfo } from "../../redux/features/auth/authSlice";
import { authService } from "../../services/authService";
import {
  FiUser, FiShoppingBag, FiEdit2, FiEye,
  FiChevronDown, FiChevronUp, FiCheckCircle, FiAlertCircle
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import axios from "axios";

// Configure axios defaults
axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';


const UserSettings = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [updateProfile, { isLoading: updating }] = useUpdateProfileMutation();
  const { data: orders = [], isLoading: loadingOrders, error } = useGetMyOrdersQuery();


  useEffect(() => {
    if (userInfo) {
      setForm((prev) => ({
        ...prev,
        username: userInfo?.username || '',
        email: userInfo.email || '',
      }));
    }
  }, [userInfo]);

  const validateForm = () => {
    const errors = {};
    if (!form.username.trim()) errors.username = "Name is required";
    if (!form.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      errors.email = "Email is invalid";
    }
    if (form.password && form.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }
    if (form.password && form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
  
    if (Object.keys(errors).length === 0) {
      try {
        // Update profile via API
        const res = await updateProfile({
          username: form.username,
          email: form.email,
          ...(form.password && { password: form.password })
        }).unwrap();

        // Update Redux state with new user info
        dispatch(updateUserInfo(res));

        // Update Firebase profile if username changed
        const currentUser = authService.getCurrentUser();
        if (currentUser && res.username && currentUser.displayName !== res.username) {
          try {
            await authService.updateFirebaseProfile({ displayName: res.username });
          } catch (firebaseError) {
            console.error('Error updating Firebase profile:', firebaseError);
            // Don't fail the entire operation for Firebase profile update
          }
        }

        toast.success('Profile updated successfully!');
        setForm((prev) => ({ ...prev, password: '', confirmPassword: '' }));
        setFormErrors({});
      } catch (err) {
        toast.error(err?.data?.message || 'Update failed');
        console.error('Profile update error:', err);
      }
    } else {
      setFormErrors(errors);
    }
  };
  

  const OrderDetails = ({ order }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
    >
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-900">Order Details</h3>
          <button
            onClick={() => setShowOrderDetails(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6">
          {/* Order Meta */}
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-gray-50 p-4 rounded-xl">
              <p className="text-sm text-gray-600">Order ID</p>
              <p className="font-medium text-gray-900">{order._id}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-xl">
              <p className="text-sm text-gray-600">Date</p>
              <p className="font-medium text-gray-900">
                {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Status Box */}
          <div className="bg-gray-50 p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Status:</span>
              <span
                className={`font-semibold capitalize ${order.orderStatus === 'delivered'
                  ? 'text-green-600'
                  : order.orderStatus === 'cancelled'
                    ? 'text-red-600'
                    : 'text-blue-600'
                  }`}
              >
                {order.orderStatus}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Payment Status:</span>
              <span
                className={`font-semibold capitalize ${order.paymentStatus === 'completed'
                  ? 'text-green-600'
                  : order.paymentStatus === 'failed'
                    ? 'text-red-600'
                    : 'text-yellow-600'
                  }`}
              >
                {order.paymentStatus}
              </span>
            </div>
          </div>

          {/* Items */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-3">Items</p>
            <div className="space-y-3">
              {order.orderItems.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
                >
                  <div className="flex items-center space-x-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                    <div>
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-600">Qty: {item.qty}</p>
                    </div>
                  </div>
                  <p className="font-medium text-gray-900">
                    ${item.price.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center">
              <p className="text-lg font-semibold text-gray-900">Total</p>
              <p className="text-lg font-semibold text-gray-900">
                ${order.totalPrice.toFixed(2)}
              </p>
            </div>
          </div>

          {/* View Details Button */}
          <div className="flex justify-end mt-6">
            <Link
              to={`/order/${order._id}`}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl transition-colors duration-200"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Account & Orders </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Manage your profile and view your order history
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex-1 py-4 px-6 text-center font-medium transition-all duration-300 ${activeTab === 'profile'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <FiUser className="inline-block mr-2" />
              Profile Settings
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex-1 py-4 px-6 text-center font-medium transition-all duration-300 ${activeTab === 'orders'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <FiShoppingBag className="inline-block mr-2" />
              My Orders
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'profile' ? (
              <motion.form
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit}
                className="max-w-3xl mx-auto space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <input
                      type="text"
                      name="username"
                      value={form.username}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${formErrors.username ? "border-red-300" : "border-gray-300"
                        }`}
                      required
                      disabled={updating}
                    />
                    {formErrors.username && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.username}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${formErrors.email ? "border-red-300" : "border-gray-300"
                        }`}
                      required
                      disabled={updating}
                    />
                    {formErrors.email && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.email}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                    <input
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${formErrors.password ? "border-red-300" : "border-gray-300"
                        }`}
                      placeholder="Leave blank to keep current"
                      disabled={updating}
                    />
                    {formErrors.password && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.password}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${formErrors.confirmPassword ? "border-red-300" : "border-gray-300"
                        }`}
                      placeholder="Confirm new password"
                      disabled={updating}
                    />
                    {formErrors.confirmPassword && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.confirmPassword}</p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className={`w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:bg-indigo-400 ${updating ? "opacity-75 cursor-not-allowed" : ""
                    }`}
                >
                  {updating ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </span>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </motion.form>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h2>
                {loadingOrders ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
                  </div>
                ) : error ? (
                  <div className="bg-red-50 text-red-600 p-4 rounded-lg">
                    {error?.data?.message || 'Failed to load orders'}
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-8">
                    <FiShoppingBag className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-gray-600">You have no orders yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {orders?.map((order) => (
                          <tr key={order._id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {order._id.slice(-8)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              ${order.totalPrice.toFixed(2)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setShowOrderDetails(true);
                                }}
                                className="text-indigo-600 hover:text-indigo-900 flex items-center space-x-1"
                              >
                                <FiEye />
                                <span>View</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {showOrderDetails && selectedOrder && (
        <OrderDetails order={selectedOrder} />
      )}
    </div>
  );
};

export default UserSettings;

