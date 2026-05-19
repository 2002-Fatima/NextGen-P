import { createSlice } from "@reduxjs/toolkit";

// Load favorites from localStorage on initial state
const loadFavoritesFromStorage = () => {
  try {
    const favorites = localStorage.getItem('favorites');
    return favorites ? JSON.parse(favorites) : [];
  } catch (error) {
    console.error('Error loading favorites from localStorage:', error);
    return [];
  }
};

const favoriteSlice = createSlice({
  name: "favorites",
  initialState: loadFavoritesFromStorage(),
  reducers: {
    addToFavorites: (state, action) => {
      // Check if the product is not already in favorites
      if (!state.some((product) => product._id === action.payload._id)) {
        state.push(action.payload);
        // Save to localStorage
        localStorage.setItem('favorites', JSON.stringify(state));
      }
    },
    removeFromFavorites: (state, action) => {
      const newState = state.filter((product) => product._id !== action.payload._id);
      // Save to localStorage
      localStorage.setItem('favorites', JSON.stringify(newState));
      return newState;
    },
    setFavorites: (state, action) => {
      // Save to localStorage
      localStorage.setItem('favorites', JSON.stringify(action.payload));
      return action.payload;
    },
  },
});

export const { addToFavorites, removeFromFavorites, setFavorites } =
  favoriteSlice.actions;
export const selectFavoriteProduct = (state) => state.favorites;
export default favoriteSlice.reducer;
