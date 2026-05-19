import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials, logout, setAuthLoading, updateUserInfo } from '../redux/features/auth/authSlice';
import { authService } from '../services/authService';
import { toast } from 'react-toastify';

export const useAuth = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userInfo, authReady, isLoading, token } = useSelector((state) => state.auth);

  const signIn = async (email, password) => {
    try {
      dispatch(setAuthLoading(true));
      const { user, token } = await authService.signInWithEmail(email, password);
      dispatch(setCredentials({ user, token }));
      toast.success('Successfully logged in');
      return { success: true };
    } catch (error) {
      toast.error(error?.message || 'Failed to sign in');
      return { success: false, error };
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const signInWithGoogle = async () => {
    try {
      dispatch(setAuthLoading(true));
      const { user, token } = await authService.signInWithGoogle();
      dispatch(setCredentials({ user, token }));
      toast.success('Successfully logged in with Google');
      return { success: true };
    } catch (error) {
      toast.error(error?.message || 'Failed to sign in with Google');
      return { success: false, error };
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const register = async (email, password, username) => {
    try {
      dispatch(setAuthLoading(true));
      const { user, token } = await authService.registerWithEmail(email, password, username);
      dispatch(setCredentials({ user, token }));
      toast.success('Successfully registered');
      return { success: true };
    } catch (error) {
      toast.error(error?.message || 'Failed to register');
      return { success: false, error };
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const signOut = async () => {
    try {
      await authService.signOut();
      dispatch(logout());
      navigate('/login');
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  const updateProfile = (updates) => {
    dispatch(updateUserInfo(updates));
  };

  const isAuthenticated = !!userInfo;
  const isAdmin = userInfo?.isAdmin || false;
  const isAuthReady = authReady;

  return {
    userInfo,
    token,
    authReady: isAuthReady,
    isLoading,
    isAuthenticated,
    isAdmin,
    signIn,
    signInWithGoogle,
    register,
    signOut,
    updateProfile,
  };
}; 