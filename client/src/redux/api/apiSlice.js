import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { authService } from '../../services/authService';

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  prepareHeaders: async (headers) => {
    const user = authService.getCurrentUser();
    
    if (user) {
      try {
        const token = await user.getIdToken(true); // Force refresh if needed
        headers.set('Authorization', `Bearer ${token}`);
      } catch (error) {
        console.error('Error getting token for API request:', error);
      }
    }
    return headers;
  },
});

// Add response interceptor for token refresh
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);
  
  if (result.error?.status === 401) {
    // Try to refresh the token
    const user = authService.getCurrentUser();
    
    if (user) {
      try {
        await user.getIdToken(true);
        // Retry the original request
        result = await baseQuery(args, api, extraOptions);
      } catch (error) {
        console.error('Error refreshing token:', error);
      }
    }
  }
  
  return result;
};

// Synchronous prepareHeaders: reads token from Redux state for reliability
export const apiSlice = createApi({
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Order', 'Product'],
  endpoints: (builder) => ({}),
  prepareHeaders: (headers, { getState }) => {
    // Read token from Redux state (set on login)
    const token = getState().auth.userInfo?.token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});
