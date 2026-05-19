import Order from "../models/orderModel.js";
import asyncHandler from '../middlewares/asyncHandler.js';
import Product from "../models/productModel.js";
import { calculateShippingCost } from "../utils/shippingUtils.js";
import { getTaxRate } from '../utils/currencyUtils.js';

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  try {
    const {
      orderItems,
      shippingAddress,
      paymentMethod,
      shippingMethod,
      notes,
    } = req.body;

    if (orderItems && orderItems.length === 0) {
      res.status(400);
      throw new Error("No order items");
    }

    // Verify products exist and get current prices
    const itemsFromDB = await Product.find({
      _id: { $in: orderItems.map((x) => x._id) },
    });

    // Recalculate all prices from DB, including deals
    const dbOrderItems = orderItems.map((itemFromClient) => {
      const matchingItemFromDB = itemsFromDB.find(
        (itemFromDB) => itemFromDB._id.toString() === itemFromClient._id
      );
      if (!matchingItemFromDB) {
        res.status(404);
        throw new Error(`Product not found: ${itemFromClient._id}`);
      }
      // If deal info present, recalculate sale price
      let price = matchingItemFromDB.price;
      if (itemFromClient.dealId && itemFromClient.discountType && itemFromClient.discountValue) {
        if (itemFromClient.discountType === 'percent') {
          price = parseFloat((matchingItemFromDB.price * (1 - itemFromClient.discountValue / 100)).toFixed(2));
        } else {
          price = parseFloat((matchingItemFromDB.price - itemFromClient.discountValue).toFixed(2));
        }
      }
      return {
        ...itemFromClient,
        product: itemFromClient._id,
        price,
        _id: undefined,
      };
    });

    // Calculate prices
    let country = shippingAddress?.country;
    if (!country) {
      console.warn('No shipping country provided for tax calculation. Defaulting to 0%.');
      country = null;
    }
    const taxRate = getTaxRate(country, order.currency || 'USD');
    const itemsPrice = dbOrderItems.reduce(
      (acc, item) => acc + item.price * item.qty,
      0
    );
    const taxPrice = Number((itemsPrice * taxRate).toFixed(2));
    const shippingPrice = calculateShippingCost(shippingMethod, itemsPrice);
    const totalPrice = Number(
      (itemsPrice + taxPrice + shippingPrice).toFixed(2)
    );

    // Compare with client totals
    if (
      Math.abs(itemsPrice - req.body.itemsPrice) > 0.05 ||
      Math.abs(taxPrice - req.body.taxPrice) > 0.05 ||
      Math.abs(shippingPrice - req.body.shippingPrice) > 0.05 ||
      Math.abs(totalPrice - req.body.totalPrice) > 0.05
    ) {
      // Log error for admin review
      console.error('Order creation mismatch:', {
        client: req.body,
        server: { itemsPrice, taxPrice, shippingPrice, totalPrice },
      });
      res.status(400);
      throw new Error('Order totals do not match server calculation. Please refresh and try again.');
    }

    // Calculate estimated delivery date
    const estimatedDelivery = new Date();
    const deliveryDays = shippingMethod === 'express' ? 2 : shippingMethod === 'priority' ? 1 : 5;
    estimatedDelivery.setDate(estimatedDelivery.getDate() + deliveryDays);

    const order = new Order({
      orderItems: dbOrderItems,
      user: req.user._id,
      shippingAddress,
      paymentMethod,
      shippingMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
      estimatedDelivery,
      notes,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'unpaid',
      orderStatus: 'pending',
      isPaid: false,
    });

    const createdOrder = await order.save();
    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      "user",
      "name email"
    );

    if (order) {
      res.json(order);
    } else {
      res.status(404);
      throw new Error("Order not found");
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update order to paid
// @route   PUT /api/orders/:id/pay
// @access  Private
const updateOrderToPaid = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.paymentStatus === 'completed') {
      res.status(400);
      throw new Error("Order is already paid");
    }

    // For COD orders, require admin authentication
    if (order.paymentMethod === 'cod' && !req.user.isAdmin) {
      res.status(403);
      throw new Error("Only admin can mark COD orders as paid");
    }

    // For online payments, verify payment details
    if (order.paymentMethod !== 'cod' && !req.body.paymentResult) {
      res.status(400);
      throw new Error("Payment details are required for online payments");
    }

    order.paymentStatus = 'completed';
    order.isPaid = true;
    order.paidAt = Date.now();

    if (order.paymentMethod !== 'cod') {
      order.paymentResult = {
        id: req.body.paymentResult.id,
        status: req.body.paymentResult.status,
        update_time: req.body.paymentResult.update_time,
        email_address: req.body.paymentResult.email_address,
      };
    }

    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update order to delivered
// @route   PUT /api/orders/:id/deliver
// @access  Private/Admin
const updateOrderToDelivered = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }
    if (order.paymentMethod !== 'cod' && order.paymentStatus !== 'completed') {
      res.status(400);
      throw new Error("Cannot deliver unpaid order");
    }


    order.isDelivered = true;
    order.deliveredAt = Date.now();
    order.orderStatus = 'delivered';
    order.trackingNumber = req.body.trackingNumber;

    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/myorders
// @access  Private
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, paymentStatus } = req.query;
    const query = {};

    if (status) query.orderStatus = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    const orders = await Order.find(query)
      .populate("user", "id name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Order.countDocuments(query);

    res.json({
      orders,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    // Only allow status changes for unpaid or pending orders
    if (order.paymentStatus === 'completed' && status !== 'delivered' && status !== 'cancelled') {
      res.status(400);
      throw new Error("Cannot change status of a paid order");
    }

    // For COD orders, only mark as paid when status is changed to processing
    // Updated
    if (
      status === 'processing' &&
      order.paymentMethod === 'cod' &&
      order.paymentStatus === 'pending'
    ) {
      order.paymentStatus = 'completed';
      order.isPaid = true;
      order.paidAt = Date.now();
    }

    // Original
    // if (status === 'processing' && order.paymentMethod === 'cod' && order.paymentStatus === 'pending') {
    //   order.paymentStatus = 'completed';
    //   order.isPaid = true;
    //   order.paidAt = Date.now();
    // }

    order.orderStatus = status;
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
  try {
    // new start : check if user is admin or the order belongs to the user
    if (!req.user.isAdmin && order.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not authorized to cancel this order");
    }
    // end
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.orderStatus === 'delivered' || order.orderStatus === 'cancelled') {
      res.status(400);
      throw new Error("Cannot cancel this order");
    }

    order.orderStatus = 'cancelled';
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get total paid revenue
// @route   GET /api/orders/revenue
// @access  Private/Admin
const getRevenue = async (req, res) => {
  try {
    const paidOrders = await Order.find({
      $or: [
        { paymentStatus: 'completed', isPaid: true },
        { paymentMethod: 'cod', paymentStatus: 'completed', isPaid: true }
      ]
    });

    const totalRevenue = paidOrders.reduce((sum, order) => sum + order.totalPrice, 0);

    res.status(200).json({
      totalRevenue,
      totalOrders: paidOrders.length,
      averageOrderValue: paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0
    });
  } catch (error) {
    console.error("Revenue calculation error:", error);
    res.status(500).json({ message: "Failed to calculate revenue", error: error.message });
  }
};

// @desc    Get monthly revenue
// @route   GET /api/orders/monthly-revenue
// @access  Private/Admin


// @desc   Get monthly revenue for chart
// @route  GET /api/orders/monthly-revenue
// @access Admin
const getMonthlyRevenue = asyncHandler(async (req, res) => {
  const currentYear = new Date().getFullYear();

  // Get all revenue from the current year, grouped by month
  const revenueData = await Order.aggregate([
  {
    $match: {
      isPaid: true,
      paidAt: {
        $gte: new Date(`${currentYear}-01-01T00:00:00Z`),
        $lte: new Date(`${currentYear}-12-31T23:59:59Z`)
      }
    },
  },
  {
    $group: {
      _id: { $month: '$paidAt' },
      revenue: { $sum: '$totalPrice' },
    },
  },
  {
    $project: {
      _id: 0,
      month: '$_id',
      revenue: 1,
    },
  },
]);


  // Initialize an array with 12 months, defaulting to 0 revenue
  const fullYearRevenue = Array.from({ length: 12 }, (_, i) => {
    const found = revenueData.find((item) => item.month === i + 1);
    return {
      month: new Date(currentYear, i).toISOString(), // month key for chart
      revenue: found ? parseFloat(found.revenue) : 0,
    };
  });

  res.json(fullYearRevenue);
});


export {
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
}; 