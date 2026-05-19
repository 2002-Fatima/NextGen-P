import { clearCart } from '../redux/features/cart/cartSlice';
import { setFavorites } from '../redux/features/favorites/favoriteSlice';
import { apiSlice } from '../redux/api/apiSlice';
import { logout } from '../redux/features/auth/authSlice';
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const useLogoutHandler = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();


  const handleLogout = async () => {
    try {

      dispatch(clearCart());
      dispatch(setFavorites([]));
      dispatch(apiSlice.util.resetApiState());
      dispatch(logout());

      localStorage.removeItem("cartItems");
      localStorage.removeItem("shippingAddress");
      localStorage.removeItem("paymentMethod");
      localStorage.removeItem("favorites");

      toast.success("Logged out successfully");
      navigate("/login"); // ✅ avoids full reload
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return handleLogout;
};

export default useLogoutHandler;

