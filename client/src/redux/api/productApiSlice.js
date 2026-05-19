import { apiSlice } from './apiSlice';
import { PRODUCTS_URL } from '../constants';

export const productApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAllProducts: builder.query({
      query: () => ({
        url: `${PRODUCTS_URL}/allproducts`,
      }),
      providesTags: ['Product'],
      keepUnusedDataFor: 5,
    }),
    getProducts: builder.query({
      query: ({
        keyword = '',
        pageNumber = 1,
        category = '',
        sort = 'newest',
        minPrice = 0,
        maxPrice = 1000
      } = {}) => ({ // <-- added `= {}` here
        url: PRODUCTS_URL,
        params: {
          keyword,
          pageNumber,
          category,
          sort,
          minPrice,
          maxPrice
        },
      }),
      providesTags: ['Product'],
      keepUnusedDataFor: 5,
    }),

    getProductDetails: builder.query({
      query: (productId) => ({
        url: `${PRODUCTS_URL}/${productId}`,
      }),
      keepUnusedDataFor: 5,
    }),
    getProductReviews: builder.query({
      query: ({
        productId,
        page = 1,
        limit = 10,
        rating,
        sort = 'newest',
        helpful = false
      }) => ({
        url: `${PRODUCTS_URL}/${productId}/reviews`,
        params: { page, limit, rating, sort, helpful },
      }),
      providesTags: (result, error, { productId }) =>
        result ? [
          { type: 'Review', id: productId },
          ...result.reviews.map(({ _id }) => ({ type: 'Review', id: _id }))
        ] : [{ type: 'Review', id: productId }],
      keepUnusedDataFor: 5,
    }),
    createProduct: builder.mutation({
      query: (data) => ({
        url: PRODUCTS_URL,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation({
      query: ({ id, data }) => ({
        url: `${PRODUCTS_URL}/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Product'],
    }),
    deleteProduct: builder.mutation({
      query: (productId) => ({
        url: `${PRODUCTS_URL}/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),
    createReview: builder.mutation({
      query: ({ productId, data }) => ({
        url: `${PRODUCTS_URL}/${productId}/reviews`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { productId }) => [
        { type: 'Review', id: productId },
        { type: 'Product', id: productId }
      ],
    }),
    updateReview: builder.mutation({
      query: ({ productId, reviewId, data }) => ({
        url: `${PRODUCTS_URL}/${productId}/reviews/${reviewId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { productId, reviewId }) => [
        { type: 'Review', id: productId },
        { type: 'Review', id: reviewId },
        { type: 'Product', id: productId }
      ],
    }),
    deleteReview: builder.mutation({
      query: ({ productId, reviewId }) => ({
        url: `${PRODUCTS_URL}/${productId}/reviews/${reviewId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { productId, reviewId }) => [
        { type: 'Review', id: productId },
        { type: 'Review', id: reviewId },
        { type: 'Product', id: productId }
      ],
    }),
    voteReviewHelpful: builder.mutation({
      query: ({ productId, reviewId, vote }) => ({
        url: `${PRODUCTS_URL}/${productId}/reviews/${reviewId}/vote`,
        method: 'POST',
        body: { vote },
      }),
      invalidatesTags: (result, error, { productId, reviewId }) => [
        { type: 'Review', id: productId },
        { type: 'Review', id: reviewId }
      ],
    }),
    moderateReview: builder.mutation({
      query: ({ productId, reviewId, action }) => ({
        url: `${PRODUCTS_URL}/${productId}/reviews/${reviewId}/moderate`,
        method: 'POST',
        body: { action },
      }),
      invalidatesTags: (result, error, { productId, reviewId }) => [
        { type: 'Review', id: productId },
        { type: 'Review', id: reviewId },
        { type: 'Product', id: productId }
      ],
    }),
    getTopProducts: builder.query({
      query: () => ({
        url: `${PRODUCTS_URL}/top`,
      }),
      keepUnusedDataFor: 5,
    }),
    getNewProducts: builder.query({
      query: () => ({
        url: `${PRODUCTS_URL}/new`,
      }),
      keepUnusedDataFor: 5,
    }),
    getFilteredProducts: builder.query({
      query: ({ checked, radio }) => ({
        url: `${PRODUCTS_URL}/filtered-products`,
        method: 'POST',
        body: { checked, radio }
      }),
      providesTags: ['Product'],
      keepUnusedDataFor: 5
    }),
    searchProducts: builder.query({
      query: (keyword) => ({
        url: `${PRODUCTS_URL}/search`,
        params: { keyword },
      }),
      providesTags: ['Product'],
      keepUnusedDataFor: 5,
    }),
  }),
});

export const {
  useGetAllProductsQuery,
  useGetProductsQuery,
  useGetProductDetailsQuery,
  useGetProductReviewsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
  useVoteReviewHelpfulMutation,
  useModerateReviewMutation,
  useGetTopProductsQuery,
  useGetNewProductsQuery,
  useGetFilteredProductsQuery,
  useSearchProductsQuery,
} = productApiSlice; 