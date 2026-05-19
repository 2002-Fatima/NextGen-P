import { apiSlice } from './apiSlice';
import { ORDERS_URL } from '../constants';

export const orderApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createOrder: builder.mutation({
      query: (orderData) => ({
        url: ORDERS_URL,
        method: 'POST',
        body: orderData,
      }),
      invalidatesTags: ['Order'],
    }),
    getOrderById: builder.query({
      query: (orderId) => `${ORDERS_URL}/${orderId}`,
      providesTags: (result, error, orderId) => [{ type: 'Order', id: orderId }],
    }),
    updateOrderToPaid: builder.mutation({
      query: ({ orderId, paymentResult }) => ({
        url: `${ORDERS_URL}/${orderId}/pay`,
        method: 'PUT',
        body: paymentResult,
      }),
      invalidatesTags: (result, error, { orderId }) => [{ type: 'Order', id: orderId }],
    }),
    updateOrderToDelivered: builder.mutation({
      query: ({ orderId, trackingNumber }) => ({
        url: `${ORDERS_URL}/${orderId}/deliver`,
        method: 'PUT',
        body: { trackingNumber },
      }),
      invalidatesTags: (result, error, { orderId }) => [{ type: 'Order', id: orderId }],
    }),
    getMyOrders: builder.query({
      query: () => `${ORDERS_URL}/myorders`,
      providesTags: ['Order'],
    }),
    getOrders: builder.query({
      query: ({ page = 1, status, paymentStatus } = {}) => ({
        url: ORDERS_URL,
        params: { page, status, paymentStatus },
      }),
      providesTags: ['Order'],
    }),
    getAllOrders: builder.query({
      query: () => `${ORDERS_URL}?limit=9999`,
      providesTags: ['Order'],
    }),
    
    updateOrderStatus: builder.mutation({
      query: ({ orderId, status }) => ({
        url: `${ORDERS_URL}/${orderId}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: (result, error, { orderId }) => [{ type: 'Order', id: orderId }],
    }),
    cancelOrder: builder.mutation({
      query: (orderId) => ({
        url: `${ORDERS_URL}/${orderId}/cancel`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, orderId) => [{ type: 'Order', id: orderId }],
    }),
    getRevenue: builder.query({
      query: () => `${ORDERS_URL}/revenue`,
      providesTags: ['Revenue'],
      transformResponse: (response) => ({
        totalRevenue: response.totalRevenue || 0,
        totalOrders: response.totalOrders || 0,
        averageOrderValue: response.averageOrderValue || 0
      }),
    }),
    getMonthlyRevenue: builder.query({
      query: () => `${ORDERS_URL}/monthly-revenue`,
      providesTags: ['Revenue'],
      transformResponse: (response) => response.map(month => ({
        ...month,
        revenue: month.revenue || 0,
        orderCount: month.orderCount || 0,
        averageOrderValue: month.averageOrderValue || 0
      })),
    }),
  }),
});

export const {
  useCreateOrderMutation,
  useGetOrderByIdQuery,
  useUpdateOrderToPaidMutation,
  useUpdateOrderToDeliveredMutation,
  useGetMyOrdersQuery,
  useGetOrdersQuery,
  useGetAllOrdersQuery,
  useUpdateOrderStatusMutation,
  useCancelOrderMutation,
  useGetRevenueQuery,
  useGetMonthlyRevenueQuery
} = orderApiSlice; 