import { 
  getAuth, 
  GoogleAuthProvider, 
  FacebookAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile as firebaseUpdateProfile,
  onAuthStateChanged,
  onIdTokenChanged
} from 'firebase/auth';
import { auth } from '../firebase';
import axios from 'axios';

// 🎯 Professional Auth Service Class
class AuthService {
  constructor() {
    this.auth = auth;
    this.googleProvider = new GoogleAuthProvider();
    this.facebookProvider = new FacebookAuthProvider();
    
    // 🚀 Configure axios defaults
    this.setupAxios();
    
    // 🔄 Setup token refresh listener
    this.setupTokenRefresh();
  }

  // 🛠️ Setup axios with proper token handling
  setupAxios() {
    axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    
    // Add request interceptor for automatic token attachment
    axios.interceptors.request.use(
      async (config) => {
        const user = this.auth.currentUser;
        if (user) {
          try {
            const token = await user.getIdToken();
            config.headers['Authorization'] = `Bearer ${token}`;
          } catch (error) {
            console.error('Error getting token for request:', error);
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor for token refresh
    axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          
          try {
            const user = this.auth.currentUser;
            if (user) {
              await user.getIdToken(true); // Force refresh
              const newToken = await user.getIdToken();
              originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
              return axios(originalRequest);
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            // Don't logout here - let the auth listener handle it
          }
        }
        
        return Promise.reject(error);
      }
    );
  }

  // 🔄 Setup automatic token refresh
  setupTokenRefresh() {
    onIdTokenChanged(this.auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdToken();
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        } catch (error) {
          console.error('Error setting token:', error);
        }
      } else {
        delete axios.defaults.headers.common['Authorization'];
      }
    });
  }

  // 🎯 Professional error handler
  handleAuthError(error) {
    console.error('Auth Error:', error);
    
    const errorMessages = {
      'auth/user-not-found': 'Invalid email or password',
      'auth/wrong-password': 'Invalid email or password',
      'auth/email-already-in-use': 'Email is already registered',
      'auth/weak-password': 'Password is too weak (minimum 6 characters)',
      'auth/popup-closed-by-user': 'Sign in was cancelled',
      'auth/popup-blocked': 'Pop-up was blocked by browser. Please allow pop-ups for this site.',
      'auth/network-request-failed': 'Network error occurred. Please check your connection.',
      'auth/invalid-email': 'Invalid email address',
      'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
      'auth/user-disabled': 'This account has been disabled.',
      'auth/operation-not-allowed': 'This sign-in method is not enabled.',
      'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
    };

    const message = errorMessages[error.code] || error.message || 'An error occurred during authentication';
    throw new Error(message);
  }

  // 🔄 Sync user with backend (protected from admin field overwrites)
  async syncUserWithBackend(user) {
    try {
      const token = await user.getIdToken();
      
      // Get provider ID from Firebase
      const providerId = user.providerData[0]?.providerId || 'password';
      
      const response = await axios.post('/users/sync', {
        firebaseUid: user.uid,
        username: user.displayName || user.email.split('@')[0],
        email: user.email,
        photoURL: user.photoURL,
        provider: providerId
      });

      return {
        user: response.data,
        token
      };
    } catch (error) {
      console.error('Failed to sync user with backend:', error);
      throw error;
    }
  }

  // 🔐 Google Sign In
  async signInWithGoogle() {
    try {
      const result = await signInWithPopup(this.auth, this.googleProvider);
      const user = result.user;
      
      // Sync with backend
      const { user: syncedUser, token } = await this.syncUserWithBackend(user);
      
      return {
        user: syncedUser,
        token
      };
    } catch (error) {
      this.handleAuthError(error);
    }
  }

  // 🔐 Facebook Sign In
  async signInWithFacebook() {
    try {
      const result = await signInWithPopup(this.auth, this.facebookProvider);
      const user = result.user;
      
      // Sync with backend
      const { user: syncedUser, token } = await this.syncUserWithBackend(user);
      
      return {
        user: syncedUser,
        token
      };
    } catch (error) {
      this.handleAuthError(error);
    }
  }

  // 🔐 Email/Password Sign In
  async signInWithEmail(email, password) {
    try {
      const result = await signInWithEmailAndPassword(this.auth, email, password);
      const user = result.user;
      
      // Sync with backend
      const { user: syncedUser, token } = await this.syncUserWithBackend(user);
      
      return {
        user: syncedUser,
        token
      };
    } catch (error) {
      this.handleAuthError(error);
    }
  }

  // 📝 Email/Password Registration
  async registerWithEmail(email, password, username) {
    try {
      const result = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = result.user;
      
      // Update Firebase profile
      await firebaseUpdateProfile(user, { 
        displayName: username,
        photoURL: user.photoURL || ''
      });
      
      // Sync with backend
      const { user: syncedUser, token } = await this.syncUserWithBackend(user);
      
      return {
        user: syncedUser,
        token
      };
    } catch (error) {
      this.handleAuthError(error);
    }
  }

  // 🔄 Password Reset
  async resetPassword(email) {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return true;
    } catch (error) {
      this.handleAuthError(error);
    }
  }

  // 🚪 Sign Out
  async signOut() {
    try {
      await signOut(this.auth);
      delete axios.defaults.headers.common['Authorization'];
    } catch (error) {
      this.handleAuthError(error);
    }
  }

  // 🔄 Force token refresh
  async refreshToken() {
    const user = this.auth.currentUser;
    if (user) {
      try {
        await user.getIdToken(true);
        return await user.getIdToken();
      } catch (error) {
        console.error('Error refreshing token:', error);
        throw error;
      }
    }
  }

  // 👤 Get current user
  getCurrentUser() {
    return this.auth.currentUser;
  }

  // 🎧 Setup auth state listener
  onAuthStateChanged(callback) {
    return onAuthStateChanged(this.auth, callback);
  }

  // 🔄 Update Firebase profile
  async updateFirebaseProfile(updates) {
    const user = this.auth.currentUser;
    if (user) {
      try {
        await firebaseUpdateProfile(user, updates);
        return true;
      } catch (error) {
        console.error('Error updating Firebase profile:', error);
        throw error;
      }
    } else {
      throw new Error('No user is currently signed in');
    }
  }
}

// 🚀 Export singleton instance
export const authService = new AuthService();
export default authService; 