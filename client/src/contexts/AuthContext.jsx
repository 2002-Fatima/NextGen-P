import React, { createContext, useContext, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setCredentials, logout, setAuthReady, setAuthLoading } from '../redux/features/auth/authSlice';
import { authService } from '../services/authService';
import { clearCart } from '../redux/features/cart/cartSlice';
import { setFavorites } from '../redux/features/favorites/favoriteSlice';

const AuthContext = createContext();

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { userInfo, authReady, isLoading } = useSelector((state) => state.auth);

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        dispatch(setAuthLoading(true));
        
        // Set up auth state listener
        const unsubscribe = authService.onAuthStateChanged(async (user) => {
          if (user) {
            try {
              console.log('🔄 Syncing user with backend...', { uid: user.uid, email: user.email });
              
              const { user: syncedUser, token } = await authService.syncUserWithBackend(user);
              dispatch(setCredentials({ user: syncedUser, token }));
              
              console.log('✅ User synced successfully:', { userId: syncedUser._id, email: syncedUser.email });
            } catch (error) {
              console.error('❌ Failed to sync user:', error);
              
              // Create fallback user object
              const fallbackUser = {
                _id: user.uid,
                username: user.displayName || user.email.split('@')[0],
                email: user.email,
                photoURL: user.photoURL,
                provider: user.providerData[0]?.providerId || 'password',
                isAdmin: false,
                lastLogin: new Date().toISOString()
              };
              
              dispatch(setCredentials({ 
                user: fallbackUser, 
                token: await user.getIdToken() 
              }));
              
              console.log('⚠️ Using fallback user data due to sync failure');
            }
          } else {
            console.log('🚪 User logged out');
            dispatch(logout());
            dispatch(clearCart());
            dispatch(setFavorites([]));
          }
        });

        dispatch(setAuthReady(true));
        dispatch(setAuthLoading(false));

        // Store unsubscribe function for cleanup
        if (typeof window !== 'undefined') {
          window.__firebaseAuthUnsubscribe = unsubscribe;
        }

        console.log('✅ Firebase auth listener initialized successfully');
      } catch (error) {
        console.error('❌ Failed to initialize Firebase auth listener:', error);
        dispatch(setAuthReady(true));
        dispatch(setAuthLoading(false));
      }
    };

    initializeAuth();
  }, [dispatch]);

  const value = {
    userInfo,
    authReady,
    isLoading,
    isAuthenticated: !!userInfo,
    isAdmin: userInfo?.isAdmin || false,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 