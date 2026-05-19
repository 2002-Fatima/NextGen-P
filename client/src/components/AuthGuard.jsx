import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import Loader from './Loader';

const AuthGuard = ({ requireAuth = true, requireAdmin = false }) => {
  const { userInfo, authReady, isLoading } = useSelector((state) => state.auth);

  // 🚫 Show loading until Firebase auth is ready
  if (!authReady || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader />
          <p className="mt-4 text-gray-600">Initializing...</p>
        </div>
      </div>
    );
  }

  // 🔒 Require authentication
  if (requireAuth && !userInfo) {
    return <Navigate to="/login" replace />;
  }

  // 👑 Require admin role
  if (requireAdmin && (!userInfo || !userInfo.isAdmin)) {
    return <Navigate to="/" replace />;
  }

  // ✅ User is authenticated and authorized
  return <Outlet />;
};

export default AuthGuard; 