// src/slices/emailLogsApiSlice.js
import { apiSlice } from './apiSlice';

export const emailLogsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getEmailLogs: builder.query({
      query: ({ search = '', status = '', sort = '-createdAt' } = {}) => ({
        url: `/email-logs?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&sort=${encodeURIComponent(sort)}`,
        method: 'GET',
      }),
      providesTags: ['EmailLog'],
      keepUnusedDataFor: 5,
    }),
    resendEmail: builder.mutation({
      query: (logId) => ({
        url: `/email-logs/${logId}/resend`,
        method: 'POST',
      }),
      invalidatesTags: ['EmailLog'],
    }),
  }),
});

export const {
  useGetEmailLogsQuery,
  useResendEmailMutation,
} = emailLogsApiSlice;
