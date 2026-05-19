import { apiSlice } from "./apiSlice";
import { PAYMENT_URL } from "../constants";

export const paymentApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Currency and exchange rates
    getExchangeRates: builder.query({
      query: () => `${PAYMENT_URL}/exchange-rates`,
      providesTags: ['ExchangeRates'],
    }),
    
    detectUserCurrency: builder.query({
      query: () => `${PAYMENT_URL}/detect-currency`,
      providesTags: ['UserCurrency'],
    }),

    // Stripe Payment
    createStripePayment: builder.mutation({
      query: (data) => ({
        url: `${PAYMENT_URL}/stripe/create-payment-intent`,
        method: 'POST',
        body: data,
      }),
    }),
    
    // Stripe checkout Session
    createStripeSession: builder.mutation({
      query: (data) => ({
        url: `${PAYMENT_URL}/stripe/create-stripe-session`,
        method: 'POST',
        body: data,
      }),
    }),
    
    // PayPal Payment
    createPayPalPayment: builder.mutation({
      query: (data) => ({
        url: `${PAYMENT_URL}/paypal/create-order`,
        method: 'POST',
        body: data,
      }),
    }),

    confirmPayPalPayment: builder.mutation({
      query: (orderId) => ({
        url: `${PAYMENT_URL}/paypal/capture-order/${orderId}`,
        method: 'POST',
      }),
    }),

    // Get Payment Details
    getPaymentDetails: builder.query({
      query: (paymentId) => `${PAYMENT_URL}/${paymentId}`,
      providesTags: (result, error, paymentId) => [{ type: 'Payment', id: paymentId }],
    }),

    // Update Payment Status
    updatePaymentStatus: builder.mutation({
      query: ({ paymentId, status }) => ({
        url: `${PAYMENT_URL}/${paymentId}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: (result, error, { paymentId }) => [{ type: 'Payment', id: paymentId }],
    }),

    // Get User Payments
    getUserPayments: builder.query({
      query: ({ page = 1, limit = 10, status, paymentMethod }) => ({
        url: `${PAYMENT_URL}/user/payments`,
        params: { page, limit, status, paymentMethod },
      }),
      providesTags: ['UserPayments'],
    }),

    // Process Refund
    processRefund: builder.mutation({
      query: ({ paymentId, amount, reason, currency }) => ({
        url: `${PAYMENT_URL}/${paymentId}/refund`,
        method: 'POST',
        body: { amount, reason, currency },
      }),
      invalidatesTags: (result, error, { paymentId }) => [
        { type: 'Payment', id: paymentId },
        'UserPayments'
      ],
    }),

    // Get Payment Analytics (Admin)
    getPaymentAnalytics: builder.query({
      query: ({ startDate, endDate, currency, paymentMethod }) => ({
        url: `${PAYMENT_URL}/analytics/dashboard`,
        params: { startDate, endDate, currency, paymentMethod },
      }),
      providesTags: ['PaymentAnalytics'],
    }),
  }),
});

export const {
  useGetExchangeRatesQuery,
  useDetectUserCurrencyQuery,
  useCreateStripePaymentMutation,
  useCreateStripeSessionMutation,
  useCreatePayPalPaymentMutation,
  useConfirmPayPalPaymentMutation,
  useGetPaymentDetailsQuery,
  useUpdatePaymentStatusMutation,
  useGetUserPaymentsQuery,
  useProcessRefundMutation,
  useGetPaymentAnalyticsQuery,
} = paymentApiSlice;