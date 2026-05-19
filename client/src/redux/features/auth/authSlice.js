import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  userInfo: null,
  token: null,
  authReady: false, // 🆕 New: tracks if Firebase auth has initialized
  isLoading: false, // 🆕 New: tracks auth operations
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      state.userInfo = action.payload.user;
      state.token = action.payload.token;
      state.authReady = true; // 🆕 Mark auth as ready
      state.isLoading = false;
    },
    logout: (state) => {
      state.userInfo = null;
      state.token = null;
      state.authReady = true; // 🆕 Keep auth ready even on logout
      state.isLoading = false;
    },
    setAuthReady: (state, action) => {
      state.authReady = action.payload;
    },
    setAuthLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    // 🆕 New: Update user info without affecting auth state
    updateUserInfo: (state, action) => {
      if (state.userInfo) {
        state.userInfo = { ...state.userInfo, ...action.payload };
      }
    },
  },
});


export const { setCredentials, logout, setAuthReady, setAuthLoading, updateUserInfo } = authSlice.actions;

export default authSlice.reducer;

