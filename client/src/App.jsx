import React from 'react';
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from './contexts/AuthContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import Chatbot from './components/Chatbot';
import Navigation from "./pages/Auth/Navigation";
import Footer from "./components/Layout/Footer";
import NotFound from "./pages/NotFound";


// Auth
import Login from "./pages/Auth/Login";
import Register from "./pages/Auth/Register";

// User Pages
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import HotDeals from "./pages/HotDeals.jsx";
import CategoryPage from "./pages/Categories/CategoryPage.jsx";
import Wishlist from "./pages/Wishlist.jsx";
import Cart from "./pages/Cart.jsx";
import ProductDetails from "./pages/Product/ProductDetails.jsx";
import HelpContact from "./pages/HelpContact.jsx";
import Profile from './pages/User/userSettings.jsx';
import Shipping from './pages/Order/Shipping';
import Checkout from './pages/Order/Checkout.jsx';
import OrderDetails from './pages/Order/OrderDetails.jsx'
import PaymentSuccess from './pages/Order/paymentSuccess.jsx'
import SearchPage from './pages/Search/SearchPage';

// Admin Pages
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import ProductManagement from "./pages/Admin/ProductManagement";
import ContactMessage from "./pages/Admin/ContactMessage";
import CategoryManagement from './pages/Admin/CategoryManagement';
import UserManagement from './pages/Admin/UserManagement';
import OrderManagement from './pages/Admin/OrderManagement.jsx';
import ReviewManagement from './pages/Admin/ReviewManagement';
import DealsManagement from './pages/Admin/DealsManagement.jsx';
import EmailLogs from './pages/Admin/EmailLogs';

// Protected Routes
import AuthGuard from "./components/AuthGuard";


const App = () => {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-gray-50 flex flex-col">
            <ToastContainer />
            <Navigation /> 
            <main className="flex-grow py-3">
              <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="hot-deals" element={<HotDeals />} />
                <Route path="/category/:categoryId" element={<CategoryPage />} />
                <Route path="/product/:id" element={<ProductDetails />} />
                <Route path="/wishlist" element={<Wishlist />} />
                <Route path="/help" element={<HelpContact />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/search" element={<SearchPage />} />

                {/* Protected User Routes */}
                <Route element={<AuthGuard requireAuth={true} />}>
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/shipping" element={<Shipping />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/payment-success" element={<PaymentSuccess />} />
                  <Route path="/order/:id" element={<OrderDetails />} />
                </Route>


                {/* Admin Routes */}
                <Route element={<AuthGuard requireAuth={true} requireAdmin={true} />}>
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="productlist" element={<ProductManagement />} />
                    <Route path="messages" element={<ContactMessage />} />
                    <Route path="categories" element={<CategoryManagement />} />
                    <Route path="userlist" element={<UserManagement />} />
                    <Route path="orderlist" element={<OrderManagement />} />
                    <Route path="reviews" element={<ReviewManagement />} />
                    <Route path="hotdeals" element={<DealsManagement />} />
                    <Route path="email-logs" element={<EmailLogs />} />
                  </Route>
                </Route>

                {/* Not Found Route */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Chatbot />
            <Footer />
          </div>
        </BrowserRouter>
      </CurrencyProvider>
    </AuthProvider>
  );
};

export default App;
