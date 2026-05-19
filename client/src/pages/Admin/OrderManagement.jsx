import React, { useState } from 'react';
import {
  useGetOrdersQuery,
  useUpdateOrderStatusMutation,
  useUpdateOrderToDeliveredMutation,
  useCancelOrderMutation,
  useUpdateOrderToPaidMutation,
} from '../../redux/api/orderApiSlice';
import { toast } from 'react-toastify';
import {
  FaSearch,
  FaSort,
  FaEye,
  FaTruck,
  FaTimes,
  FaCheck,
  FaCreditCard,
  FaEdit,
} from 'react-icons/fa';
import { format, isValid } from 'date-fns';

const OrderManagement = () => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [newPaymentStatus, setNewPaymentStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  const {
    data: ordersData,
    isLoading,
    isError,
    refetch,
  } = useGetOrdersQuery({
    page,
    status: statusFilter,
    paymentStatus: paymentStatusFilter,
  });

  const [updateOrderStatus] = useUpdateOrderStatusMutation();
  const [updateOrderToDelivered] = useUpdateOrderToDeliveredMutation();
  const [updateOrderToPaid] = useUpdateOrderToPaidMutation();
  const [cancelOrder] = useCancelOrderMutation();

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateOrderStatus({ orderId, status: newStatus }).unwrap();
      toast.success('Order status updated successfully');
      refetch();
      setIsEditingStatus(false);
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to update order status');
    }
  };

  const handlePaymentStatusChange = async (orderId, newPaymentStatus) => {
    try {
      if (newPaymentStatus === 'completed') {
        if (selectedOrder.paymentMethod === 'cod') {
          if (window.confirm('Are you sure you want to mark this COD order as paid? This action cannot be undone.')) {
            await updateOrderToPaid({ orderId, paymentResult: { status: 'completed' } }).unwrap();
          } else {
            return;
          }
        } else {
          if (!selectedOrder.paymentResult) {
            toast.error('Payment details are required for online payments');
            return;
          }
          await updateOrderToPaid({ orderId, paymentResult: selectedOrder.paymentResult }).unwrap();
        }
      } else {
        await updateOrderStatus({ orderId, status: newPaymentStatus }).unwrap();
      }
      toast.success('Payment status updated successfully');
      refetch();
      setIsEditingStatus(false);
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to update payment status');
    }
  };

  const handleMarkAsDelivered = async (orderId) => {
    if (!trackingNumber) {
      toast.error('Please enter a tracking number');
      return;
    }
    try {
      await updateOrderToDelivered({ orderId, trackingNumber }).unwrap();
      toast.success('Order marked as delivered');
      refetch();
      setTrackingNumber('');
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to mark order as delivered');
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await cancelOrder(orderId).unwrap();
      toast.success('Order cancelled successfully');
      refetch();
    } catch (error) {
      toast.error(error?.data?.message || 'Failed to cancel order');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    refetch();
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'unpaid':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-screen">Loading...</div>;
  if (isError) return <div className="text-red-500 text-center">Error loading orders</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Order Management</h1>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                placeholder="Search orders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
              />
              <FaSearch className="absolute left-3 top-3 text-gray-400" />
            </div>
          </div>
          <div className="flex gap-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select
              value={paymentStatusFilter}
              onChange={(e) => setPaymentStatusFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="">All Payment Statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </form>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('orderNumber')}
                >
                  <div className="flex items-center">
                    Order #
                    <FaSort className="ml-2" />
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                  onClick={() => handleSort('createdAt')}
                >
                  <div className="flex items-center">
                    Date
                    <FaSort className="ml-2" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {ordersData?.orders?.map((order) => (
                <tr key={order._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      #{order._id.slice(-6)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {format(new Date(order.createdAt), 'MMM d, yyyy')}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{order.user?.name}</div>
                    <div className="text-sm text-gray-500">{order.user?.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      ${order.totalPrice.toFixed(2)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                          order.orderStatus
                        )}`}
                      >
                        {order.orderStatus}
                      </span>
                      <button
                        onClick={() => {
                          setSelectedOrder(order);
                          setNewStatus(order.orderStatus);
                          setIsEditingStatus(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <FaEdit size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPaymentStatusColor(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus}
                      </span>
                      <button
                        onClick={() => {
                          setSelectedOrder(order);
                          setNewPaymentStatus(order.paymentStatus);
                          setIsEditingStatus(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <FaEdit size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View Details"
                      >
                        <FaEye />
                      </button>
                      {order.orderStatus === 'shipped' && (
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="text-green-600 hover:text-green-900"
                          title="Mark as Delivered"
                        >
                          <FaTruck />
                        </button>
                      )}
                      {order.orderStatus !== 'delivered' &&
                        order.orderStatus !== 'cancelled' && (
                          <button
                            onClick={() => handleCancelOrder(order._id)}
                            className="text-red-600 hover:text-red-900"
                            title="Cancel Order"
                          >
                            <FaTimes />
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center mt-4">
        <div className="text-sm text-gray-700">
          Showing page {page} of {ordersData?.totalPages}
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 border rounded-lg disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={() => setPage((prev) => prev + 1)}
            disabled={page === ordersData?.totalPages}
            className="px-4 py-2 border rounded-lg disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center   overflow-y-auto">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Order Details</h2>
              <button
                onClick={() => {
                  setSelectedOrder(null);
                  setIsEditingStatus(false);
                  setTrackingNumber('');
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <FaTimes />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold">Order Information</h3>
                  <p>Order #: {selectedOrder._id.slice(-6)}</p>
                  <p>Date: {format(new Date(selectedOrder.createdAt), 'MMM d, yyyy')}</p>
                  {isEditingStatus ? (
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-gray-700">Order Status</label>
                      <select
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value)}
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        onClick={() => handleStatusChange(selectedOrder._id, newStatus)}
                        className="mt-2 bg-blue-500 text-white px-3 py-1 rounded text-sm"
                      >
                        Update Status
                      </button>
                    </div>
                  ) : (
                    <p>Status: {selectedOrder.orderStatus}</p>
                  )}
                  {isEditingStatus ? (
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-gray-700">Payment Status</label>
                      <select
                        value={newPaymentStatus}
                        onChange={(e) => setNewPaymentStatus(e.target.value)}
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                      >
                        <option value="unpaid">Unpaid</option>
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="failed">Failed</option>
                      </select>
                      {newPaymentStatus === 'completed' && selectedOrder.paymentMethod === 'cod' && (
                        <p className="mt-2 text-sm text-yellow-600">
                          Note: Marking a COD order as paid will update the payment status and record the payment.
                        </p>
                      )}
                      <button
                        onClick={() => handlePaymentStatusChange(selectedOrder._id, newPaymentStatus)}
                        className="mt-2 bg-blue-500 text-white px-3 py-1 rounded text-sm"
                      >
                        Update Payment Status
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p>Payment Status: {selectedOrder.paymentStatus}</p>
                      <p>Payment Method: {selectedOrder.paymentMethod}</p>
                      {selectedOrder.isPaid && (
                        <p>Paid At: {format(new Date(selectedOrder.paidAt), 'MMM d, yyyy HH:mm')}</p>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">Customer Information</h3>
                  <p>Name: {selectedOrder.shippingAddress?.name}</p>
                  <p>Email: {selectedOrder.shippingAddress?.email}</p>
                </div>
              </div>
              <div>
                <h3 className="font-semibold">Shipping Address</h3>
                <p>{selectedOrder.shippingAddress?.street}</p>
                <p>
                  {selectedOrder.shippingAddress?.city},{' '}
                  {selectedOrder.shippingAddress?.postalCode}
                </p>
                <p>{selectedOrder.shippingAddress?.country}</p>
              </div>
              <div>
                <h3 className="font-semibold">Order Items</h3>
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-4 py-2">Product</th>
                      <th className="px-4 py-2">Quantity</th>
                      <th className="px-4 py-2">Price</th>
                      <th className="px-4 py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.orderItems?.map((item) => (
                      <tr key={item._id}>
                        <td className="px-4 py-2">{item.name}</td>
                        <td className="px-4 py-2">{item.qty}</td>
                        <td className="px-4 py-2">${item.price.toFixed(2)}</td>
                        <td className="px-4 py-2">
                          ${(item.price * item.qty).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold">Payment Details</h3>
                  <p>Method: {selectedOrder.paymentMethod}</p>
                  <p>Subtotal: ${selectedOrder.itemsPrice.toFixed(2)}</p>
                  <p>Tax: ${selectedOrder.taxPrice.toFixed(2)}</p>
                  <p>Shipping: ${selectedOrder.shippingPrice.toFixed(2)}</p>
                  <p className="font-bold">
                    Total: ${selectedOrder.totalPrice.toFixed(2)}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold">Shipping Details</h3>
                  <p>Method: {selectedOrder.shippingMethod}</p>
                  <p>
                    Estimated Delivery:{' '}
                    {selectedOrder.estimatedDelivery && isValid(new Date(selectedOrder.estimatedDelivery)) ? (
                      format(new Date(selectedOrder.estimatedDelivery), 'MMM d, yyyy')
                    ) : (
                      'N/A'
                    )}
                  </p>
                  {selectedOrder.trackingNumber && (
                    <p>Tracking #: {selectedOrder.trackingNumber}</p>
                  )}
                  {selectedOrder.orderStatus === 'shipped' && !selectedOrder.trackingNumber && (
                    <div className="mt-2">
                      <input
                        type="text"
                        placeholder="Enter tracking number"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                      />
                      <button
                        onClick={() => handleMarkAsDelivered(selectedOrder._id)}
                        className="mt-2 bg-green-500 text-white px-3 py-1 rounded text-sm"
                      >
                        Mark as Delivered
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {selectedOrder.notes && (
                <div>
                  <h3 className="font-semibold">Notes</h3>
                  <p>{selectedOrder.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderManagement; 