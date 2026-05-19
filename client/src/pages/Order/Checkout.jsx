import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useCreateOrderMutation } from '../../redux/api/orderApiSlice';
import { useCreateStripeSessionMutation, useCreatePayPalPaymentMutation, useConfirmPayPalPaymentMutation } from '../../redux/api/paymentApiSlice';
import { clearCart } from '../../redux/features/cart/cartSlice';
import { toast } from 'react-toastify';
import { FaSpinner, FaLock, FaTruck, FaCreditCard, FaCheck, FaMapMarkerAlt, FaTag, FaFire, FaShieldAlt, FaMoneyBillWave } from 'react-icons/fa';
import { loadStripe } from '@stripe/stripe-js';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { useCurrency } from '../../contexts/CurrencyContext';
import PaymentMethodSelector from '../../components/PaymentMethodSelector';
import CurrencySwitcher from '../../components/CurrencySwitcher';
import { calculateCartTotals } from '../../Utils/cartUtils';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const getDealBadge = (dealType) => {
  if (dealType === 'hot') return { text: 'Hot Deal', color: 'bg-red-500' };
  if (dealType === 'daily') return { text: 'Deal of the Day', color: 'bg-indigo-600' };
  if (dealType === 'sale') return { text: 'Sale', color: 'bg-green-600' };
  return null;
};

const Checkout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { cartItems, shippingAddress } = useSelector((state) => state.cart);
  const { userInfo } = useSelector((state) => state.auth);
  const { selectedCurrency, convertPrice, formatPrice, getCurrencySymbol } = useCurrency();
  
  const [createOrder, { isLoading: orderLoading }] = useCreateOrderMutation();
  const [createStripeSession, { isLoading: stripeLoading }] = useCreateStripeSessionMutation();
  const [createPayPalPayment, { isLoading: paypalLoading }] = useCreatePayPalPaymentMutation();
  const [confirmPayPalPayment, { isLoading: confirmPaypalLoading }] = useConfirmPayPalPaymentMutation();

  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Centralized price calculations
  const { itemsPrice, taxPrice, taxRate, shippingPrice, totalPrice } = calculateCartTotals({
    cartItems,
    shippingAddress,
    shippingMethod,
    selectedCurrency,
  });

  const handleSubmit = async (e) => {
    e?.preventDefault();

    if (!userInfo) {
      toast.error('Please login to continue');
      navigate('/login');
      return;
    }

    if (!shippingAddress) {
      toast.error('Please add shipping address');
      navigate('/shipping');
      return;
    }

    try {
      setIsPlacingOrder(true);

      const orderData = {
        orderItems: cartItems.map(item => ({
          ...item,
          price: convertPrice(item.salePrice || item.price, 'USD', selectedCurrency),
          dealId: item.dealId,
          dealType: item.dealType,
          discountType: item.discountType,
          discountValue: item.discountValue,
          originalPrice: convertPrice(item.price, 'USD', selectedCurrency)
        })),
        shippingAddress,
        paymentMethod,
        shippingMethod,
        currency: selectedCurrency,
        itemsPrice,
        taxPrice,
        shippingPrice,
        totalPrice,
      };

      const res = await createOrder(orderData).unwrap();
      dispatch(clearCart());
      navigate(`/order/${res._id}`);
      toast.success('Order placed successfully');
    } catch (error) {
      toast.error(error?.data?.message || error.message);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleCODOrder = async () => {
    if (paymentMethod !== 'cod') return;
    await handleSubmit(new Event('submit'));
  };

  const handleStripeCheckout = async () => {
    try {
      setLoading(true);
  
      const data = await createStripeSession({
        cartItems: cartItems.map(item => ({
          ...item,
          price: convertPrice(item.salePrice || item.price, 'USD', selectedCurrency),
          dealId: item.dealId,
          dealType: item.dealType,
          discountType: item.discountType,
          discountValue: item.discountValue,
          originalPrice: convertPrice(item.price, 'USD', selectedCurrency)
        })),
        userId: userInfo?._id,
        shippingAddress,
        paymentMethod,
        shippingMethod,
        currency: selectedCurrency,
        itemsPrice,
        taxPrice,
        shippingPrice,
        totalPrice,
      }).unwrap();
  
      if (!data || !data.url) {
        throw new Error(data.message || 'Failed to create Stripe session');
      }
  
      window.location.href = data.url;
      dispatch(clearCart());
    } catch (error) {
      toast.error(error.message || 'Stripe checkout initialization failed');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // PayPal Handlers  
  const createPayPalOrder = async () => {
    try {
      const res = await createPayPalPayment({
        amount: totalPrice,
        currency: selectedCurrency,
        orderId: `order_${Date.now()}`
      }).unwrap();
      return res.id;
    } catch (err) {
      toast.error('Failed to create PayPal order');
      console.error(err);
    }
  };
  
  const onApprovePayPalOrder = async (data, actions) => {
    try {
      const res = await confirmPayPalPayment(data.orderID).unwrap();
      console.log('PayPal capture success:', res);
      await handleSubmit(new Event('submit'));
      toast.success('Payment completed via PayPal');
    } catch (error) {
      console.error('PayPal capture failed:', error);
      toast.error('PayPal payment capture failed');
    }
  };

  const isLoading = orderLoading || stripeLoading || paypalLoading || confirmPaypalLoading || isPlacingOrder;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="p-6 border-b bg-gradient-to-r from-blue-600 to-purple-600 text-white">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold">Secure Checkout</h1>
                <p className="text-blue-100 mt-1">Complete your purchase with confidence</p>
              </div>
              <CurrencySwitcher showLabel={false} />
            </div>
          </div>
          
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-6">
              {/* Left Side - Payment & Shipping */}
              <div className="lg:col-span-2 space-y-8">
                {/* Shipping Address */}
                <div className="bg-gray-50 rounded-lg p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center">
                    <FaMapMarkerAlt className="mr-2 text-blue-600" />
                    Shipping Address
                  </h2>
                  <div className="bg-white p-4 rounded-lg border">
                    <p className="font-medium">{shippingAddress?.name}</p>
                    <p className="text-gray-600">{shippingAddress?.email}</p>
                    <p className="text-gray-600">{shippingAddress?.address}</p>
                    <p className="text-gray-600">{shippingAddress?.city}, {shippingAddress?.postalCode}</p>
                    <p className="text-gray-600">{shippingAddress?.country}</p>
                    <p className="text-gray-600">Phone: {shippingAddress?.phone}</p>
                    <button
                      type="button"
                      onClick={() => navigate('/shipping')}
                      className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Change Address
                    </button>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="bg-gray-50 rounded-lg p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center">
                    <FaShieldAlt className="mr-2 text-green-600" />
                    Payment Method
                  </h2>
                  <PaymentMethodSelector
                    selectedMethod={paymentMethod}
                    onMethodChange={setPaymentMethod}
                    disabled={isLoading}
                  />
                </div>

                {/* Shipping Method */}
                <div className="bg-gray-50 rounded-lg p-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center">
                    <FaTruck className="mr-2 text-purple-600" />
                    Shipping Method
                  </h2>
                  <div className="space-y-3">
                    {[
                      { type: 'standard', label: 'Standard Shipping', days: '5-7 business days', cost: formatPrice(5) },
                      { type: 'express', label: 'Express Shipping', days: '2-3 business days', cost: formatPrice(10) },
                      { type: 'priority', label: 'Priority Shipping', days: '1-2 business days', cost: formatPrice(15) },
                    ].map((method) => (
                      <label key={method.type} className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50 bg-white">
                        <input
                          type="radio"
                          name="shipping"
                          value={method.type}
                          checked={shippingMethod === method.type}
                          onChange={(e) => setShippingMethod(e.target.value)}
                          className="form-radio h-5 w-5 text-blue-600"
                        />
                        <div className="ml-4 flex-1">
                          <div className="font-medium">{method.label}</div>
                          <div className="text-sm text-gray-600">{method.days}</div>
                        </div>
                        <div className="text-sm font-medium text-blue-600">{method.cost}</div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Side - Order Summary */}
              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-6 sticky top-6">
                  <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
                  <div className="space-y-4">
                    {cartItems.map((item) => {
                      const hasDeal = item.salePrice && item.salePrice !== item.price;
                      const itemPrice = hasDeal ? convertPrice(item.salePrice, 'USD', selectedCurrency) : convertPrice(item.price, 'USD', selectedCurrency);
                      const badge = hasDeal ? getDealBadge(item.dealType) : null;
                      
                      return (
                        <div key={item._id} className="flex items-center justify-between border-b pb-4">
                          <div className="flex items-center space-x-4">
                            <div className="relative">
                              <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-lg" />
                              {hasDeal && badge && (
                                <span className={`absolute -top-1 -left-1 text-white text-xs px-1 py-0.5 rounded ${badge.color}`}>
                                  {item.dealType === 'hot' ? <FaFire className="inline" /> : <FaTag className="inline" />}
                                </span>
                              )}
                            </div>
                            <div>
                              <h3 className="font-medium text-gray-800">{item.name}</h3>
                              <p className="text-sm text-gray-600">Qty: {item.qty}</p>
                              {hasDeal && (
                                <p className="text-xs text-green-600 font-medium">
                                  {item.discountType === 'percent' ? `${item.discountValue}% OFF` : `-${getCurrencySymbol()}${item.discountValue} OFF`}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-gray-800">{formatPrice(itemPrice * item.qty)}</p>
                            {hasDeal && (
                              <p className="text-xs text-gray-400 line-through">{formatPrice(convertPrice(item.price, 'USD', selectedCurrency) * item.qty)}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="space-y-3 pt-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium">{formatPrice(itemsPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax{taxRate > 0 ? ` (${Math.round(taxRate * 100)}%)` : ''}</span>
                      <span className="font-medium">{formatPrice(taxPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping</span>
                      <span className="font-medium">{formatPrice(shippingPrice)}</span>
                    </div>
                    <div className="border-t pt-4 flex justify-between font-semibold text-lg">
                      <span>Total</span>
                      <span className="text-green-600">{formatPrice(totalPrice)}</span>
                    </div>
                  </div>

                  {/* Payment buttons */}
                  <div className="mt-6 space-y-3">
                    {isLoading ? (
                      <button type="button" disabled className="w-full py-3 rounded-lg bg-blue-500 text-white flex justify-center items-center gap-2">
                        <FaSpinner className="animate-spin" /> Processing...
                      </button>
                    ) : (
                      <>
                        {paymentMethod === 'stripe' && (
                          <button
                            type="button"
                            onClick={handleStripeCheckout}
                            className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
                          >
                            <FaCreditCard /> Pay with Card
                          </button>
                        )}

                        {paymentMethod === 'paypal' && (
                          <PayPalScriptProvider options={{ 
                            'client-id': import.meta.env.VITE_PAYPAL_CLIENT_ID,
                            currency: selectedCurrency
                          }}>
                            <PayPalButtons
                              createOrder={(data, actions) => createPayPalOrder()}
                              onApprove={onApprovePayPalOrder}
                              style={{ layout: 'vertical' }}
                            />
                          </PayPalScriptProvider>
                        )}

                        {paymentMethod === 'cod' && (
                          <button
                            type="button"
                            onClick={handleCODOrder}
                            className="w-full py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2"
                          >
                            <FaMoneyBillWave /> Place COD Order
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  
                  <div className="mt-4 text-center text-sm text-gray-600">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <FaLock className="text-green-600" />
                      <span>Your payment is secure and encrypted</span>
                    </div>
                    <p>By placing your order, you agree to our Terms of Service</p>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Checkout;

