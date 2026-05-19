import { apiSlice } from './apiSlice';

export const searchApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Global search across products, categories, etc.
    globalSearch: builder.query({
      query: (searchTerm) => ({
        url: '/search',
        params: { q: searchTerm },
      }),
      keepUnusedDataFor: 300, // Cache for 5 minutes
    }),

    // Advanced product search with filters
    searchProducts: builder.query({
      query: (params) => ({
        url: '/search/products',
        params: {
          query: params.query,
          category: params.category,
          minPrice: params.minPrice,
          maxPrice: params.maxPrice,
          sort: params.sort,
          page: params.page,
          limit: 12
        },
      }),
      providesTags: ['Product'],
      keepUnusedDataFor: 300,
    }),

    // Enhanced search suggestions/autocomplete
    getSearchSuggestions: builder.query({
      query: (term) => ({
        url: '/search/suggestions',
        params: { q: term },
      }),
      keepUnusedDataFor: 300,
    }),

    // Search history
    getSearchHistory: builder.query({
      query: () => '/search/history',
      providesTags: ['Search'],
    }),

    // ✅ NEW: Real searchProducts query
    getSearchProducts: builder.query({
      query: ({ query, page = 1, limit = 5 }) =>
        `/search/products?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
    }),

    // Save search term
    saveSearchTerm: builder.mutation({
      query: (term) => ({
        url: '/search/history',
        method: 'POST',
        body: { term },
      }),
      invalidatesTags: ['Search'],
    }),

    // Popular searches
    getPopularSearches: builder.query({
      query: () => '/search/popular',
      keepUnusedDataFor: 3600, // Cache for 1 hour
    }),

    // Search analytics (admin only)
    getSearchAnalytics: builder.query({
      query: () => '/search/analytics',
      providesTags: ['SearchAnalytics'],
    }),
  }),
});

export const {
  useGlobalSearchQuery,
  useSearchProductsQuery,
  useGetSearchSuggestionsQuery,
  useGetSearchHistoryQuery,
  useGetSearchProductsQuery,
  useSaveSearchTermMutation,
  useGetPopularSearchesQuery,
  useGetSearchAnalyticsQuery,
} = searchApiSlice; 