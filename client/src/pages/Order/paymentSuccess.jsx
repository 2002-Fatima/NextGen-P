import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const session_id = searchParams.get("session_id");
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const { data } = await axios.get(`/api/orders/verify-session/${session_id}`);
        if (data.success) {
          setOrder(data.order);
        } else {
          alert("Payment failed. Please contact support.");
          navigate('/');
        }
      } catch (err) {
        console.error("Verification error:", err);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    if (session_id) {
      verifyPayment();
    } else {
      navigate('/');
    }
  }, [session_id, navigate]);

  if (loading) return <p>Verifying payment...</p>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Payment Successful ✅</h1>
      <p className="mt-2 text-lg">Thank you! Your order has been placed.</p>
      {order && (
        <div className="mt-4 bg-white p-4 shadow rounded">
          <p><strong>Order ID:</strong> {order._id}</p>
          <p><strong>Amount Paid:</strong> ${(order.totalAmount).toFixed(2)}</p>
          <p><strong>Status:</strong> {order.paymentStatus}</p>
        </div>
      )}
    </div>
  );
};

export default PaymentSuccess;

