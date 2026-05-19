import { apiSlice } from './apiSlice';
import { CONTACT_URL } from '../constants';

export const contactApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAllMessages: builder.query({
      query: () => ({
        url: `${CONTACT_URL}`,
        method: 'GET',
      }),
      providesTags: ['Contact'],
      keepUnusedDataFor: 5,
    }),
    getMessageDetails: builder.query({
      query: (messageId) => ({
        url: `${CONTACT_URL}/${messageId}`,
        method: 'GET',
      }),
      providesTags: ['Contact'],
      keepUnusedDataFor: 5,
    }),
    createContactMessage: builder.mutation({
      query: (data) => ({
        url: `${CONTACT_URL}`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Contact'],
    }),
    replyToMessage: builder.mutation({
      query: ({ messageId, replyData }) => ({
        url: `${CONTACT_URL}/${messageId}/reply`,
        method: 'POST',
        body: replyData,
      }),
      invalidatesTags: ['Contact'],
    }),
    markAsRead: builder.mutation({
      query: (messageId) => ({
        url: `${CONTACT_URL}/${messageId}/read`,
        method: 'PUT',
      }),
      invalidatesTags: ['Contact'],
    }),
    deleteMessage: builder.mutation({
      query: (messageId) => ({
        url: `${CONTACT_URL}/${messageId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Contact'],
    }),
    getUnreadCount: builder.query({
      query: () => ({
        url: `${CONTACT_URL}/unread/count`,
        method: 'GET',
      }),
      providesTags: ['Contact'],
      keepUnusedDataFor: 5,
    }),
    // getEmailLogs: builder.query({
    //   query: ({ search = '', status = '', sort = '-createdAt' } = {}) => ({
    //     url: `/api/email-logs?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&sort=${encodeURIComponent(sort)}`,
    //     method: 'GET',
    //   }),
    //   providesTags: ['EmailLog'],
    //   keepUnusedDataFor: 5,
    // }),
    // resendEmail: builder.mutation({
    //   query: (logId) => ({
    //     url: `/api/email-logs/${logId}/resend`,
    //     method: 'POST',
    //   }),
    //   invalidatesTags: ['EmailLog'],
    // }),
    getMyMessages: builder.query({
      query: () => ({
        url: `${CONTACT_URL}/my`,
        method: 'GET',
      }),
      providesTags: ['Contact'],
      keepUnusedDataFor: 5,
    }),
  }),
});

export const {
  useGetAllMessagesQuery,
  useGetMessageDetailsQuery,
  useCreateContactMessageMutation,
  useReplyToMessageMutation,
  useMarkAsReadMutation,
  useDeleteMessageMutation,
  useGetUnreadCountQuery,
  useGetEmailLogsQuery,
  useResendEmailMutation,
  useGetMyMessagesQuery,
} = contactApiSlice; 