import express from 'express';
import { verifyFirebaseToken, adminOnly } from '../middlewares/verifyFirebaseToken.js';
import {
  createStripePayment,
  createStripeCheckoutSession,
  createPayPalOrder,
  capturePayPalOrder,
  getPaymentDetails,
  updatePaymentStatus,
  getExchangeRatesEndpoint,
  detectUserCurrencyEndpoint,
  getPaymentAnalytics,
  getUserPayments,
  processRefund
} from '../controllers/paymentController.js';

const router = express.Router();

// Currency and exchange rate routes (public)
router.get('/exchange-rates', getExchangeRatesEndpoint);
router.get('/detect-currency', detectUserCurrencyEndpoint);

// Stripe payment routes
// info: Stripe gives a ready-made professional Checkout page — you just redirect the user to it.
router.post("/stripe/create-stripe-session", createStripeCheckoutSession); 
// info: You (developer) build your own custom card form on your website using Stripe Elements.
router.post('/stripe/create-payment-intent', verifyFirebaseToken, createStripePayment); 

// PayPal payment routes
router.post('/paypal/create-order', verifyFirebaseToken, createPayPalOrder);
router.post('/paypal/capture-order/:orderId', verifyFirebaseToken, capturePayPalOrder);

// Payment management routes (authenticated)
router.get('/:paymentId', verifyFirebaseToken, getPaymentDetails);
router.put('/:paymentId/status', verifyFirebaseToken, updatePaymentStatus);
router.get('/user/payments', verifyFirebaseToken, getUserPayments);
router.post('/:paymentId/refund', verifyFirebaseToken, processRefund);

// Analytics routes (admin only)
router.get('/analytics/dashboard', verifyFirebaseToken, adminOnly, getPaymentAnalytics);

export default router; 