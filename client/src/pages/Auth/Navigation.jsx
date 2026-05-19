import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useGetCategoriesQuery } from "../../redux/api/categoryApiSlice";
import { useAuth } from "../../hooks/useAuth";
import EnhancedSearchBar from "../../components/Search/EnhancedSearchBar";
import CurrencySwitcher from "../../components/CurrencySwitcher";
import {
  FiHome,
  FiShoppingBag,
  FiHeart,
  FiShoppingCart,
  FiGrid,
  FiLogOut,
  FiPackage,
  FiUsers,
  FiList,
  FiBox,
  FiSettings,
  FiMenu,
  FiX,
  FiSearch,
  FiXCircle,
  FiHelpCircle,
  FiMail,
  FiUser,
  FiChevronDown,
  FiTrendingUp
} from "react-icons/fi";

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userInfo } = useSelector((state) => state.auth);
  const { cartItems } = useSelector((state) => state.cart);
  const favorites = useSelector((state) => state.favorites);
  const { signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isShopDropdownOpen, setIsShopDropdownOpen] = useState(false);

  const shopDropdownRef = useRef(null);

  const { data: categories = [] } = useGetCategoriesQuery();

  // Close shop dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (shopDropdownRef.current && !shopDropdownRef.current.contains(event.target)) {
        setIsShopDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Custom LogOut Hook 
  const logoutHandler = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Hide navigation in admin routes
  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav className="bg-white shadow-lg border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center">
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                SmartEmall
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className="text-gray-700 hover:text-indigo-600 transition-colors font-medium"
            >
              Home
            </Link>

            {/* Shop Dropdown */}
            <div className="relative" ref={shopDropdownRef}>
              <button
                onClick={() => setIsShopDropdownOpen(!isShopDropdownOpen)}
                className="text-gray-700 hover:text-indigo-600 transition-colors font-medium flex items-center"
              >
                Shop
                <FiChevronDown className={`ml-1 transition-transform ${isShopDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isShopDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <Link
                    to="/shop"
                    className="block px-4 py-2 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    onClick={() => setIsShopDropdownOpen(false)}
                  >
                    All Products
                  </Link>
                  {categories.slice(0, 5).map((category) => (
                    <Link
                      key={category._id}
                      to={`/category/${category._id}`}
                      className="block px-4 py-2 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      onClick={() => setIsShopDropdownOpen(false)}
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/hot-deals"
              className="text-gray-700 hover:text-red-500 transition-colors font-medium"
            >
              Hot Deals
            </Link>

            <Link
              to="/help"
              className="text-gray-700 hover:text-indigo-600 transition-colors font-medium"
            >
              Help & Contact
            </Link>
          </div>

          {/* Enhanced Search Bar */}
          <div className="flex-1 mx-8">
            <EnhancedSearchBar 
              variant="expanded"
              placeholder="Search products, categories, brands..."
              showVoiceSearch={true}
              showImageSearch={false}
            />
          </div>

          {/* Right Side Icons */}
          <div className="flex items-center space-x-4">
            {/* Currency Switcher */}
            <div className="hidden lg:block">
              <CurrencySwitcher showLabel={false} />
            </div>

            <Link
              to="/wishlist"
              className="text-gray-700 hover:text-indigo-600 transition-colors relative"
            >
              <FiHeart className="w-6 h-6" />
              {favorites.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {favorites.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className="text-gray-700 hover:text-indigo-600 transition-colors relative"
            >
              <FiShoppingCart className="w-6 h-6" />
              {cartItems.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {cartItems.reduce((a, c) => a + c.qty, 0)}
                </span>
              )}
            </Link>

            {userInfo ? (
              <div className="relative group">
                <button className="flex items-center space-x-2 text-gray-700 hover:text-indigo-600 transition-colors">
                  <div className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center">
                    {userInfo.photoURL ? (
                      <img
                        src={userInfo.photoURL}
                        alt={userInfo.username}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <FiUser className="w-4 h-4" />
                    )}
                  </div>
                  <span className="hidden lg:block font-medium">{userInfo.username}</span>
                </button>

                {/* User Dropdown */}
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                  <Link
                    to="/profile"
                    className="block px-4 py-2 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                  >
                    <FiUser className="inline-block w-4 h-4 mr-2" />
                    Profile
                  </Link>
                  
                  {userInfo.isAdmin && (
                    <Link
                      to="/admin"
                      className="block px-4 py-2 text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    >
                      <FiSettings className="inline-block w-4 h-4 mr-2" />
                      Admin Panel
                    </Link>
                  )}
                  
                  <button
                    onClick={logoutHandler}
                    className="block w-full text-left px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <FiLogOut className="inline-block w-4 h-4 mr-2" />
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="text-gray-700 hover:text-indigo-600 transition-colors font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                >
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden text-gray-700 hover:text-indigo-600 transition-colors"
            >
              {isMobileMenuOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4">
            <div className="space-y-4">
              <Link
                to="/"
                className="block text-gray-700 hover:text-indigo-600 transition-colors font-medium"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Home
              </Link>
              
              <Link
                to="/shop"
                className="block text-gray-700 hover:text-indigo-600 transition-colors font-medium"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Shop
              </Link>
              
              <Link
                to="/hot-deals"
                className="block text-gray-700 hover:text-red-500 transition-colors font-medium"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Hot Deals
              </Link>
              
              <Link
                to="/help"
                className="block text-gray-700 hover:text-indigo-600 transition-colors font-medium"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Help & Contact
              </Link>

              {/* Mobile Currency Switcher */}
              <div className="pt-2">
                <CurrencySwitcher />
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
