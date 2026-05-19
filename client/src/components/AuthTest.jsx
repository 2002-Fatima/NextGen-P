import React from 'react';
import { useSelector } from 'react-redux';
import { useAuth } from '../hooks/useAuth';

const AuthTest = () => {
  const { userInfo, authReady, isLoading } = useSelector((state) => state.auth);
  const { isAuthenticated, isAdmin, signOut } = useAuth();

  if (!authReady) {
    return (
      <div className="p-4 bg-yellow-100 border border-yellow-400 rounded">
        <h3 className="font-bold text-yellow-800">Auth Status: Initializing...</h3>
        <p className="text-yellow-700">Firebase auth is being initialized</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-4 bg-blue-100 border border-blue-400 rounded">
        <h3 className="font-bold text-blue-800">Auth Status: Loading...</h3>
        <p className="text-blue-700">Auth operation in progress</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="p-4 bg-red-100 border border-red-400 rounded">
        <h3 className="font-bold text-red-800">Auth Status: Not Authenticated</h3>
        <p className="text-red-700">User is not logged in</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-green-100 border border-green-400 rounded">
      <h3 className="font-bold text-green-800">Auth Status: Authenticated ✅</h3>
      <div className="mt-2 space-y-1 text-green-700">
        <p><strong>User ID:</strong> {userInfo._id}</p>
        <p><strong>Username:</strong> {userInfo.username}</p>
        <p><strong>Email:</strong> {userInfo.email}</p>
        <p><strong>Admin:</strong> {isAdmin ? 'Yes' : 'No'}</p>
        <p><strong>Provider:</strong> {userInfo.provider}</p>
        <p><strong>Last Login:</strong> {new Date(userInfo.lastLogin).toLocaleString()}</p>
      </div>
      <button
        onClick={signOut}
        className="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
      >
        Test Logout
      </button>
    </div>
  );
};

export default AuthTest; 