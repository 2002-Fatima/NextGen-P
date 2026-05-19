import React from 'react';
import { Link } from 'react-router-dom';
import { FiPieChart, FiBell, FiUser } from 'react-icons/fi';

const AdminHeader = () => {
  return (
    <header className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <button
              type="button"
              className="text-gray-500 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <FiPieChart className="h-6 w-6" />
            </button>
            <Link to="/admin" className="ml-4 text-xl font-semibold text-gray-900">
              Admin Panel
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            <button
              type="button"
              className="p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <FiBell className="h-6 w-6" />
            </button>
            <div className="relative">
              <button
                type="button"
                className="flex items-center space-x-2 text-gray-500 hover:text-gray-600 focus:outline-none"
              >
                <FiUser className="h-6 w-6" />
                <span className="hidden md:block">Admin</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader; 