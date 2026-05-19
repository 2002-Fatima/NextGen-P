import { useGetMyOrdersQuery } from '../../redux/api/orderApiSlice';
import { FaSpinner } from 'react-icons/fa';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const OrderList = () => {
  const { data: orders, isLoading } = useGetMyOrdersQuery();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <FaSpinner className="animate-spin text-4xl text-blue-600" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Orders</h1>

      {orders?.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600 mb-4">You haven't placed any orders yet.</p>
          <Link
            to="/shop"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders?.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-lg shadow-md overflow-hidden"
            >
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-semibold">Order #{order._id}</h2>
                    <p className="text-gray-600">
                      {format(new Date(order.createdAt), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                  <div className="mt-4 md:mt-0">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                        order.orderStatus === 'delivered'
                          ? 'bg-green-100 text-green-800'
                          : order.orderStatus === 'cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {order.orderStatus.charAt(0).toUpperCase() +
                        order.orderStatus.slice(1)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-600 mb-2">
                      Shipping Address
                    </h3>
                    <p className="text-gray-800">
                      {order.shippingAddress.address}
                      <br />
                      {order.shippingAddress.city}, {order.shippingAddress.postalCode}
                      <br />
                      {order.shippingAddress.country}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-600 mb-2">
                      Payment Method
                    </h3>
                    <p className="text-gray-800">
                      {order.paymentMethod.charAt(0).toUpperCase() +
                        order.paymentMethod.slice(1)}
                    </p>
                    <p
                      className={`mt-1 ${
                        order.paymentStatus === 'completed'
                          ? 'text-green-600'
                          : order.paymentStatus === 'failed'
                          ? 'text-red-600'
                          : 'text-yellow-600'
                      }`}
                    >
                      {order.paymentStatus.charAt(0).toUpperCase() +
                        order.paymentStatus.slice(1)}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-600 mb-2">
                      Order Total
                    </h3>
                    <p className="text-2xl font-bold text-gray-800">
                      ${order.totalPrice.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-sm font-medium text-gray-600 mb-2">
                    Order Items
                  </h3>
                  <div className="space-y-4">
                    {order.orderItems.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center space-x-4">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                          <div>
                            <h4 className="font-medium">{item.name}</h4>
                            <p className="text-gray-600">Qty: {item.qty}</p>
                          </div>
                        </div>
                        <p className="font-medium">
                          ${(item.price * item.qty).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <Link
                    to={`/order/${order._id}`}
                    className="inline-block bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderList; 