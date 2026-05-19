import React from "react";
import { NavLink, Link } from "react-router-dom";

import { FaHome, FaBox, FaUsers, FaShoppingCart, FaComments, FaList, FaStar , FaSyncAlt} from 'react-icons/fa';

import {
  FiHome,
  FiShoppingBag,
  FiUsers,
  FiGrid,
  FiMail,
  FiList,
  FiMenu,
  FiX,
  FiLogOut,
  FiTrendingUp
} from "react-icons/fi";

const menuItems = [
  { path: '/admin', icon: <FaHome />, label: 'Dashboard' },
  { path: '/admin/productlist', icon: <FaBox />, label: 'Products' },
  { path: '/admin/userlist', icon: <FaUsers />, label: 'Users' },
  { path: '/admin/orderlist', icon: <FaShoppingCart />, label: 'Orders' },
  { path: '/admin/messages', icon: <FaComments />, label: 'Messages' },
  { path: '/admin/categories', icon: <FaList />, label: 'Categories' },
  { path: '/admin/reviews', icon: <FaStar />, label: 'Reviews' },
  { path: '/admin/hotdeals', icon: <FiTrendingUp />, label: 'Hot Deals' },
  { path: '/admin/email-logs', icon: <FaSyncAlt />, label: 'Emails Logs' },
];

const AdminSidebar = ({ isOpen, setIsOpen }) => {


  return (
    <div className={`fixed inset-y-0 left-0 bg-white shadow-lg ${isOpen ? 'w-64' : 'w-20'} transition-all duration-300`}>
      <div className="flex flex-col h-full">
        {/* Toggle Button */}
        <div className="flex items-center justify-between p-4 border-b">
          {isOpen && <h1 className="text-xl font-bold text-gray-800">AISmartMall</h1>}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            {isOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${isActive
                  ? "bg-indigo-50 text-indigo-600"
                  : "text-gray-600 hover:bg-gray-50"
                }`
              }
            >
              {item.icon}
              {isOpen && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Exit Button */}
        <div className="p-4 border-t">
          <Link to="/">
            <button
              className="flex items-center w-full px-4 py-2 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-50"
            >
              <FiLogOut className="w-5 h-5" />
              {isOpen && <span>Exit</span>}
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminSidebar; 