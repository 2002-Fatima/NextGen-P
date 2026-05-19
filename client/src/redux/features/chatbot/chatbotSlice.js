import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  baseURL: 'http://localhost:5000',
  withCredentials: true
});

export const sendMessage = createAsyncThunk(
  'chatbot/sendMessage',
  async (message, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/api/chatbot/chat', { message });
      return data;
    } catch (error) {
      console.error('Chatbot API Error:', error);
      return rejectWithValue(error.message || 'Failed to send message');
    }
  }
);

const initialState = {
  messages: [],
  loading: false,
  error: null,
  isOpen: false,
  retryCount: 0,
};

const chatbotSlice = createSlice({
  name: 'chatbot',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    clearMessages: (state) => {
      state.messages = [];
    },
    toggleChatbot: (state) => {
      state.isOpen = !state.isOpen;
    },
    closeChatbot: (state) => {
      state.isOpen = false;
    },
    resetRetryCount: (state) => {
      state.retryCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({
          role: 'assistant',
          content: action.payload.response,
        });
        state.retryCount = 0;
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.retryCount += 1;
        
        if (state.retryCount >= 3) {
          state.messages.push({
            role: 'assistant',
            content: 'Sorry, I\'m having trouble connecting. Please try again later.',
          });
          state.retryCount = 0;
        }
      });
  },
});

export const {
  addMessage,
  clearMessages,
  toggleChatbot,
  closeChatbot,
  resetRetryCount,
} = chatbotSlice.actions;

export default chatbotSlice.reducer; 