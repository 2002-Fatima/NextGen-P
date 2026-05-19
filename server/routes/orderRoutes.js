import express from 'express';
import {
  createOrder,
  getOrderById,
  updateOrderToPaid,
  updateOrderToDelivered,
  getMyOrders,
  getOrders,
  updateOrderStatus,
  cancelOrder,
  getRevenue,
  getMonthlyRevenue
  
} from '../controllers/orderController.js';
import { verifyFirebaseToken, adminOnly } from '../middlewares/verifyFirebaseToken.js';

const router = express.Router();

// Create a new order
router.post('/', verifyFirebaseToken, createOrder);

// Get Revenue (adminOnly only)
router.get('/revenue', verifyFirebaseToken, adminOnly, getRevenue);
router.get('/monthly-revenue', verifyFirebaseToken, adminOnly,  getMonthlyRevenue);

// Get logged in user's orders
router.get('/myorders', verifyFirebaseToken, getMyOrders);

// Get order by ID
router.get('/:id', verifyFirebaseToken, getOrderById);

// Update order to paid
router.put('/:id/pay', verifyFirebaseToken, updateOrderToPaid);

// Update order to delivered (adminOnly only)
router.put('/:id/deliver', verifyFirebaseToken, adminOnly, updateOrderToDelivered);


// Get all orders (adminOnly only)
router.get('/', verifyFirebaseToken, adminOnly, getOrders);


// Update order status (adminOnly only)
router.put('/:id/status', verifyFirebaseToken, adminOnly, updateOrderStatus);

// Cancel order
router.put('/:id/cancel', verifyFirebaseToken, cancelOrder);

export default router; 