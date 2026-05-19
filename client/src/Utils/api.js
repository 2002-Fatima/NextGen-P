const BASE_API_URL = import.meta.env.VITE_API_URL; // ✅ http://localhost:5000/api

export const apiRequest = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${BASE_API_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      ...options,
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || 'API request failed');
    }

    return await response.json();
  } catch (error) {
    console.error('API Request Error:', error.message);
    throw error;
  }
};
