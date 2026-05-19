import React from 'react';
import { FiUsers, FiShoppingBag, FiDollarSign, FiBox, FiTrendingUp, FiTrendingDown } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  useGetAllProductsQuery,
} from '../../redux/api/productApiSlice';
import {
  useGetAllUsersQuery,
} from '../../redux/api/authApiSlice';
import {
  useGetAllOrdersQuery,
  useGetRevenueQuery,
  useGetMonthlyRevenueQuery
} from '../../redux/api/orderApiSlice';
import {
  useGetAllMessagesQuery,
} from '../../redux/api/contactApiSlice';
import { Link } from 'react-router-dom';

import Loader from '../../components/Loader';

const AdminDashboard = () => {
  const { data: revenue, isLoading: revenueLoading, error: revenueError } = useGetRevenueQuery();
  const {
    data: monthlyRevenueData,
    isLoading: loadingMonthlyRevenue
  } = useGetMonthlyRevenueQuery();

  const {
    data: products,
    isLoading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useGetAllProductsQuery();

  const {
    data: users,
    isLoading: usersLoading,
    error: usersError,
    refetch: refetchUsers,
  } = useGetAllUsersQuery();

  const {
    data: orderData,
    isLoading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
  } = useGetAllOrdersQuery();

  const orders = orderData?.orders || [];


  const {
    data: messages,
    isLoading: messagesLoading,
    error: messagesError,
    refetch: refetchMessages,
  } = useGetAllMessagesQuery();

  // Calculate metrics
  const totalRevenue = revenue?.totalRevenue || 0;

  const totalOrders = orders?.length || 0;
  const totalProducts = products?.length || 0;
  const totalCustomers = users?.filter(user => !user.isAdmin).length || 0;

  // Prepare chart data
  const chartData = monthlyRevenueData?.map(item => ({
    month: new Date(item.month).toLocaleString('default', { month: 'short' }),
    revenue: Number(item.revenue), // <-- NOT .toFixed(2)
  })) || [];



  if (productsLoading || usersLoading || ordersLoading || messagesLoading || loadingMonthlyRevenue) {
    return <Loader />;
  }


  if (productsError || usersError || ordersError || messagesError) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <p>Error loading dashboard data. Please try again later.</p>
          <div className="mt-2">
            <button
              onClick={() => {
                refetchProducts();
                refetchUsers();
                refetchOrders();
                refetchMessages();
              }}
              className="text-red-600 hover:text-red-700 font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard Overview</h1>
        <div className="flex gap-4">
          <Link
            to="/admin/categories"
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
          >
            Manage Categories
          </Link>
          <Link
            to="/admin/products"
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
          >
            Manage Products
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total Revenue</p>
              <h3 className="text-2xl font-bold text-gray-800">${totalRevenue.toFixed(2)}</h3>
              <p className="text-sm text-green-500 flex items-center mt-2">
                <FiTrendingUp className="mr-1" />
                +12.5% from last month
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <FiDollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total Orders</p>
              <h3 className="text-2xl font-bold text-gray-800">{totalOrders}</h3>
              <p className="text-sm text-green-500 flex items-center mt-2">
                <FiTrendingUp className="mr-1" />
                +8.2% from last month
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <FiShoppingBag className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total Products</p>
              <h3 className="text-2xl font-bold text-gray-800">{totalProducts}</h3>
              <p className="text-sm text-red-500 flex items-center mt-2">
                <FiTrendingDown className="mr-1" />
                -2.3% from last month
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <FiBox className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total Customers</p>
              <h3 className="text-2xl font-bold text-gray-800">{totalCustomers}</h3>
              <p className="text-sm text-green-500 flex items-center mt-2">
                <FiTrendingUp className="mr-1" />
                +5.7% from last month
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <FiUsers className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Revenue Overview</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `$${value}`} />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#C4B5FD" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <Bar
                dataKey="revenue"
                fill="url(#barGradient)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>

        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Recent Orders</h2>
            <Link to="/admin/orders" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
              View All
            </Link>
          </div>
          <div className="space-y-4">
            {orders?.slice(0, 5).map((order) => (
              <div key={order._id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${order.status === 'Delivered' ? 'bg-green-500' :
                    order.status === 'Processing' ? 'bg-blue-500' :
                      order.status === 'Pending' ? 'bg-yellow-500' :
                        'bg-red-500'
                    }`} />
                  <div>
                    <p className="font-medium text-gray-800">{order.shippingAddress.name || 'Guest'}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()} •
                      {order.paymentMethod === 'cod' ? ' COD' : ' Online'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-800">${order.totalPrice.toFixed(2)}</p>
                  <p className={`text-sm font-medium ${order.status === 'Delivered' ? 'text-green-500' :
                    order.status === 'Processing' ? 'text-blue-500' :
                      order.status === 'Pending' ? 'text-yellow-500' :
                        'text-red-500'
                    }`}>
                    {order.status}
                  </p>
                </div>
              </div>
            ))}
            {orders?.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No recent orders
              </div>
            )}
          </div>
        </div>

        {/* Recent Messages */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Recent Messages</h2>
            <Link to="/admin/messages" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
              View All
            </Link>
          </div>
          <div className="space-y-4">
            {messages?.slice(0, 5).map((message) => (
              <div key={message._id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${message.isRead ? 'bg-gray-300' : 'bg-blue-500'}`} />
                  <div>
                    <p className="font-medium text-gray-800">{message.name}</p>
                    <p className="text-sm text-gray-500">{message.email}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">
                    {new Date(message.createdAt).toLocaleDateString()}
                  </p>
                  <p className={`text-sm font-medium ${message.isRead ? 'text-gray-500' : 'text-blue-500'}`}>
                    {message.isRead ? 'Read' : 'New'}
                  </p>
                </div>
              </div>
            ))}
            {messages?.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No recent messages
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
