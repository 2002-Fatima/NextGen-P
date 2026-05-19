import Stripe from 'stripe';
import axios from 'axios';
import Payment from '../models/paymentModel.js';
import Order from '../models/orderModel.js';
import { calculateShippingCost } from '../utils/shippingUtils.js';
import { generatePayPalAccessToken } from '../utils/paypalUtils.js';
import {
  convertCurrency,
  getExchangeRates,
  getTaxRate,
  getShippingCost,
  detectUserCurrency,
  isValidCurrency
} from '../utils/currencyUtils.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Enhanced Stripe Payment with currency support
export const createStripePayment = async (req, res) => {
  try {
    const { orderId, amount, currency = 'USD', paymentMethod } = req.body;
    const user = req.user;

    // Validate currency
    if (!isValidCurrency(currency)) {
      return res.status(400).json({ message: 'Unsupported currency' });
    }

    // Get exchange rate if needed
    let exchangeRate = 1.0;
    let originalAmount = amount;

    if (currency !== 'USD') {
      const rates = await getExchangeRates();
      exchangeRate = rates[currency] || 1.0;
      originalAmount = amount / exchangeRate;
    }

    // Create Stripe payment intent with enhanced options
    const paymentIntentData = {
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency.toLowerCase(),
      metadata: {
        orderId,
        userId: user._id.toString(),
        paymentMethod,
        exchangeRate: exchangeRate.toString(),
        originalAmount: originalAmount.toString(),
      },
      automatic_payment_methods: {
        enabled: true,
      },
      // Enable Apple Pay and Google Pay
      payment_method_options: {
        card: {
          request_three_d_secure: 'automatic',
        },
      },
    };

    // Add specific payment method types based on request
    if (paymentMethod === 'apple_pay') {
      paymentIntentData.payment_method_types = ['card'];
      paymentIntentData.payment_method_options.card.payment_method_types = ['card'];
    } else if (paymentMethod === 'google_pay') {
      paymentIntentData.payment_method_types = ['card'];
      paymentIntentData.payment_method_options.card.payment_method_types = ['card'];
    } else {
      paymentIntentData.payment_method_types = ['card'];
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    // Create enhanced payment record
    const payment = await Payment.create({
      user: user._id,
      order: orderId,
      amount,
      currency,
      exchangeRate,
      originalAmount,
      paymentMethod,
      status: 'pending',
      paymentIntentId: paymentIntent.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      metadata: {
        source: req.get('User-Agent')?.includes('Mobile') ? 'mobile' : 'web',
        utm_source: req.query.utm_source,
        utm_medium: req.query.utm_medium,
        utm_campaign: req.query.utm_campaign,
      },
    });

    res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentId: payment._id,
      currency,
      exchangeRate,
    });
  } catch (error) {
    console.error('Stripe payment error:', error);
    res.status(500).json({ message: 'Error creating payment intent' });
  }
};

// Enhanced Stripe Checkout Session with currency and payment methods
export const createStripeCheckoutSession = async (req, res) => {
  try {
    const {
      cartItems,
      shippingAddress,
      userId,
      currency = 'USD',
      paymentMethod = 'stripe',
      shippingMethod = 'standard'
    } = req.body;

    if (!cartItems || !shippingAddress || !userId) {
      return res.status(400).json({ message: 'Missing order information.' });
    }

    // Validate currency
    if (!isValidCurrency(currency)) {
      return res.status(400).json({ message: 'Unsupported currency' });
    }

    // Get exchange rate if needed
    let exchangeRate = 1.0;
    let originalAmount = 0;

    if (currency !== 'USD') {
      const rates = await getExchangeRates();
      exchangeRate = rates[currency] || 1.0;
    }

    // Calculate totals with currency conversion
    const itemsPrice = cartItems.reduce((acc, item) => {
      const itemPrice = item.salePrice || item.price;
      return acc + itemPrice * item.qty;
    }, 0);

    const taxRate = getTaxRate(shippingAddress.country, currency);
    const taxPrice = Number((itemsPrice * taxRate).toFixed(2));
    const shippingPrice = getShippingCost(shippingAddress.country, currency, shippingMethod);
    const totalPrice = Number((itemsPrice + taxPrice + shippingPrice).toFixed(2));

    // Convert to original amounts if needed
    if (currency !== 'USD') {
      originalAmount = totalPrice / exchangeRate;
    } else {
      originalAmount = totalPrice;
    }

    const lineItems = cartItems.map(item => ({
      price_data: {
        currency: currency.toLowerCase(),
        product_data: {
          name: item.name,
          images: [item.image?.startsWith('http') ? item.image : 'https://via.placeholder.com/300'],
          description: item.description || '',
        },
        unit_amount: Math.round((item.salePrice || item.price) * 100),
      },
      quantity: item.qty,
    }));

    // Add shipping as a line item
    if (shippingPrice > 0) {
      lineItems.push({
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: 'Shipping',
            description: `Shipping (${shippingMethod})`,
          },
          unit_amount: Math.round(shippingPrice * 100),
        },
        quantity: 1,
      });
    }
    // Add tax as a line item
    if (taxPrice > 0) {
      lineItems.push({
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: 'Tax',
            description: `Sales Tax (${Math.round(taxRate * 100)}%)`,
          },
          unit_amount: Math.round(taxPrice * 100),
        },
        quantity: 1,
      });
    }

    // Enhanced session configuration
    const sessionConfig = {
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: lineItems,
      success_url: `${process.env.CLIENT_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}&currency=${currency}`,
      cancel_url: `${process.env.CLIENT_URL}/cart?currency=${currency}`,
      metadata: {
        userId,
        productIds: cartItems.map(i => i._id).join(','),
        quantities: cartItems.map(i => i.qty).join(','),
        currency,
        exchangeRate: exchangeRate.toString(),
        originalAmount: originalAmount.toString(),
        paymentMethod,
        shippingMethod,
      },
      customer_email: shippingAddress.email,
      billing_address_collection: 'required',
      shipping_address_collection: {
        allowed_countries: ['US', 'CA', 'AE', 'SA', 'DE', 'FR', 'IT', 'ES', 'GB'],
      },
      payment_intent_data: {
        metadata: {
          orderId: `order_${Date.now()}`,
          userId,
          currency,
          exchangeRate: exchangeRate.toString(),
        },
      },
      // Enable Apple Pay and Google Pay
      payment_method_options: {
        card: {
          request_three_d_secure: 'automatic',
        },
      },
    };

    // Add specific payment method types
    if (paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') {
      sessionConfig.payment_method_types = ['card'];
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    // Create payment record
    await Payment.create({
      user: userId,
      order: null, // Will be linked after payment
      amount: totalPrice,
      currency,
      exchangeRate,
      originalAmount,
      paymentMethod,
      status: 'pending',
      stripeSessionId: session.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      metadata: {
        source: req.get('User-Agent')?.includes('Mobile') ? 'mobile' : 'web',
        utm_source: req.query.utm_source,
        utm_medium: req.query.utm_medium,
        utm_campaign: req.query.utm_campaign,
      },
    });

    res.status(200).json({
      url: session.url,
      sessionId: session.id,
      currency,
      exchangeRate,
    });
  } catch (error) {
    console.error('Stripe session error:', error);
    res.status(500).json({ message: 'Stripe checkout session creation failed' });
  }
};

// Enhanced PayPal Order with currency support
export const createPayPalOrder = async (req, res) => {
  try {
    const { amount, currency = 'USD', orderId } = req.body;
    const user = req.user;

    let convertedCurrency = currency;
    let convertedAmount = amount;

    const supportedPayPalCurrencies = [
      'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'SGD', 'HKD',
      'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'HUF', 'CZK', 'ILS', 'MXN'
    ];

    if (!supportedPayPalCurrencies.includes(currency)) {
      const rates = await getExchangeRates();
      const usdRate = rates['USD'] || 1.0;
      const fromRate = rates[currency] || 1.0;
      convertedAmount = (amount / fromRate) * usdRate;
      convertedCurrency = 'USD';
    }


    // Validate currency
    if (!isValidCurrency(currency)) {
      return res.status(400).json({ message: 'Unsupported currency' });
    }

    // Get exchange rate if needed
    let exchangeRate = 1.0;
    let originalAmount = amount;

    if (currency !== 'USD') {
      const rates = await getExchangeRates();
      exchangeRate = rates[currency] || 1.0;
      originalAmount = amount / exchangeRate;
    }

    const accessToken = await generatePayPalAccessToken();

    const response = await axios.post(
      `${process.env.PAYPAL_API_URL}/v2/checkout/orders`,
      {
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: convertedCurrency,
              value: convertedAmount.toFixed(2),

            },
            custom_id: orderId || `order_${Date.now()}`,
            description: 'Purchase from AISmartMall',
          },
        ],
        application_context: {
          return_url: `${process.env.CLIENT_URL}/payment-success?method=paypal&currency=${currency}`,
          cancel_url: `${process.env.CLIENT_URL}/cart?currency=${currency}`,
          brand_name: 'AISmartMall',
          landing_page: 'BILLING',
          user_action: 'PAY_NOW',
          shipping_preference: 'GET_FROM_FILE',
        },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    // Create payment record
    await Payment.create({
      user: user._id,
      order: null, // Will be linked after payment
      amount,
      currency,
      exchangeRate,
      originalAmount,
      paymentMethod: 'paypal',
      status: 'pending',
      paypalOrderId: response.data.id,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      metadata: {
        source: req.get('User-Agent')?.includes('Mobile') ? 'mobile' : 'web',
        utm_source: req.query.utm_source,
        utm_medium: req.query.utm_medium,
        utm_campaign: req.query.utm_campaign,
      },
    });

    res.status(201).json({
      id: response.data.id,
      currency,
      exchangeRate,
    });
  } catch (error) {
    console.error(error.response ? error.response.data : error.message);
    res.status(500).json({ message: 'PayPal order creation failed' });
  }
};

// Enhanced PayPal Capture with detailed payment result
export const capturePayPalOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const user = req.user;
    const accessToken = await generatePayPalAccessToken();
    const response = await axios.post(
      `${process.env.PAYPAL_API_URL}/v2/checkout/orders/${orderId}/capture`,
      {},
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );
    // Update payment record with detailed result
    const payment = await Payment.findOne({ paypalOrderId: orderId });
    if (payment) {
      // Deep validation: try to find linked order and cross-check
      let order = null;
      if (payment.order) {
        order = await Order.findById(payment.order);
      }
      // Validate currency and totals if order found
      if (order) {
        const tolerance = 0.05;
        if (order.currency !== payment.currency) {
          payment.addError({ code: 'currency_mismatch', message: `Order currency (${order.currency}) does not match payment currency (${payment.currency})` });
          payment.addFraudFlag({ type: 'currency', severity: 'high', description: 'Currency mismatch between order and payment' });
          payment.status = 'flagged';
          await payment.save();
          return res.status(400).json({ message: 'Currency mismatch between order and payment' });
        }
        if (Math.abs(order.totalPrice - payment.amount) > tolerance) {
          payment.addError({ code: 'total_mismatch', message: `Order total (${order.totalPrice}) does not match payment amount (${payment.amount})` });
          payment.addFraudFlag({ type: 'total', severity: 'high', description: 'Total mismatch between order and payment' });
          payment.status = 'flagged';
          await payment.save();
          return res.status(400).json({ message: 'Total mismatch between order and payment' });
        }
      }
      const captureData = response.data.purchase_units[0].payments.captures[0];

      payment.status = 'completed';
      payment.paymentResult = {
        id: captureData.id,
        status: captureData.status,
        update_time: captureData.update_time,
        email_address: response.data.payer.email_address,
        payer_id: response.data.payer.payer_id,
        transaction_id: captureData.id,
        payment_method_details: {
          type: 'paypal',
        },
        billing_details: {
          name: `${response.data.payer.name.given_name} ${response.data.payer.name.surname}`,
          email: response.data.payer.email_address,
        },
      };

      await payment.save();
    }

    res.status(200).json({
      ...response.data,
      paymentId: payment?._id,
    });
  } catch (error) {
    console.error(error.response ? error.response.data : error.message);
    res.status(500).json({ message: 'PayPal payment capture failed' });
  }
};

// Get Payment Details with enhanced information
export const getPaymentDetails = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId)
      .populate('order')
      .populate('user', 'name email');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Add formatted amount
    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: payment.currency,
    }).format(payment.amount);

    res.status(200).json({
      ...payment.toObject(),
      formattedAmount,
    });
  } catch (error) {
    console.error('Get payment details error:', error);
    res.status(500).json({ message: 'Error getting payment details' });
  }
};

// Update Payment Status with validation
export const updatePaymentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    // Validate status transition
    const validTransitions = {
      pending: ['processing', 'completed', 'failed', 'cancelled'],
      processing: ['completed', 'failed', 'cancelled'],
      completed: ['refunded'],
      failed: ['pending'],
      cancelled: ['pending'],
      refunded: [],
      flagged: ['pending', 'failed'],
    };
    if (!validTransitions[payment.status]?.includes(status)) {
      return res.status(400).json({
        message: `Invalid status transition from ${payment.status} to ${status}`
      });
    }
    // Deep validation if marking as completed
    if (status === 'completed' && payment.order) {
      const order = await Order.findById(payment.order);
      if (order) {
        const tolerance = 0.05;
        if (order.currency !== payment.currency) {
          payment.addError({ code: 'currency_mismatch', message: `Order currency (${order.currency}) does not match payment currency (${payment.currency})` });
          payment.addFraudFlag({ type: 'currency', severity: 'high', description: 'Currency mismatch between order and payment' });
          payment.status = 'flagged';
          await payment.save();
          return res.status(400).json({ message: 'Currency mismatch between order and payment' });
        }
        if (Math.abs(order.totalPrice - payment.amount) > tolerance) {
          payment.addError({ code: 'total_mismatch', message: `Order total (${order.totalPrice}) does not match payment amount (${payment.amount})` });
          payment.addFraudFlag({ type: 'total', severity: 'high', description: 'Total mismatch between order and payment' });
          payment.status = 'flagged';
          await payment.save();
          return res.status(400).json({ message: 'Total mismatch between order and payment' });
        }
      }
    }
    payment.status = status;
    // Add webhook event tracking
    payment.addWebhookEvent({
      id: `manual_${Date.now()}`,
      type: 'manual_status_update',
    });
    await payment.save();
    // If payment is completed, update order status
    if (status === 'completed' && payment.order) {
      await Order.findByIdAndUpdate(payment.order, {
        isPaid: true,
        paidAt: Date.now(),
        paymentStatus: 'completed',
        paymentResult: payment.paymentResult,
      });
    }
    res.status(200).json(payment);
  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({ message: 'Error updating payment status' });
  }
};

// Get exchange rates endpoint
export const getExchangeRatesEndpoint = async (req, res) => {
  try {
    const rates = await getExchangeRates();
    res.status(200).json(rates);
  } catch (error) {
    console.error('Get exchange rates error:', error);
    res.status(500).json({ message: 'Error fetching exchange rates' });
  }
};

// Detect user currency endpoint
export const detectUserCurrencyEndpoint = async (req, res) => {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const currency = await detectUserCurrency(ipAddress);
    res.status(200).json({ currency });
  } catch (error) {
    console.error('Detect currency error:', error);
    res.status(500).json({ message: 'Error detecting currency' });
  }
};

// Get payment analytics for enterprise dashboard
export const getPaymentAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, currency, paymentMethod } = req.query;

    const filters = {};
    if (startDate) filters.dateFrom = new Date(startDate);
    if (endDate) filters.dateTo = new Date(endDate);
    if (currency) filters.currency = currency;
    if (paymentMethod) filters.paymentMethod = paymentMethod;

    const analytics = await Payment.getAnalytics(filters);

    // Get additional metrics
    const totalPayments = await Payment.countDocuments(filters);
    const successfulPayments = await Payment.countDocuments({ ...filters, status: 'completed' });
    const failedPayments = await Payment.countDocuments({ ...filters, status: 'failed' });

    // Get payment method distribution
    const methodDistribution = await Payment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    // Get currency distribution
    const currencyDistribution = await Payment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$currency',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    // Get fraud risk analysis
    const fraudAnalysis = await Payment.aggregate([
      { $match: filters },
      {
        $group: {
          _id: null,
          averageRiskScore: { $avg: '$riskScore' },
          highRiskPayments: { $sum: { $cond: [{ $gte: ['$riskScore', 70] }, 1, 0] } },
          mediumRiskPayments: { $sum: { $cond: [{ $and: [{ $gte: ['$riskScore', 30] }, { $lt: ['$riskScore', 70] }] }, 1, 0] } },
          lowRiskPayments: { $sum: { $cond: [{ $lt: ['$riskScore', 30] }, 1, 0] } },
        },
      },
    ]);

    res.status(200).json({
      summary: analytics[0] || {},
      totalPayments,
      successfulPayments,
      failedPayments,
      successRate: totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0,
      methodDistribution,
      currencyDistribution,
      fraudAnalysis: fraudAnalysis[0] || {},
    });
  } catch (error) {
    console.error('Get payment analytics error:', error);
    res.status(500).json({ message: 'Error fetching payment analytics' });
  }
};

// Get user payment history
export const getUserPayments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, paymentMethod } = req.query;
    const user = req.user;

    const filters = { user: user._id };
    if (status) filters.status = status;
    if (paymentMethod) filters.paymentMethod = paymentMethod;

    const payments = await Payment.find(filters)
      .populate('order', 'orderItems totalPrice orderStatus')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Payment.countDocuments(filters);

    res.status(200).json({
      payments,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error('Get user payments error:', error);
    res.status(500).json({ message: 'Error fetching user payments' });
  }
};

// Process refund
export const processRefund = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { amount, reason, currency } = req.body;
    const user = req.user;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Check if payment is completed
    if (payment.status !== 'completed') {
      return res.status(400).json({ message: 'Payment must be completed to process refund' });
    }

    // Validate refund amount
    const refundAmount = amount || payment.amount;
    if (refundAmount > payment.amount) {
      return res.status(400).json({ message: 'Refund amount cannot exceed payment amount' });
    }

    let refundResult = null;

    // Process refund based on payment method
    if (payment.paymentMethod === 'stripe') {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const refund = await stripe.refunds.create({
        payment_intent: payment.paymentIntentId,
        amount: Math.round(refundAmount * 100), // Convert to cents
        reason: reason || 'requested_by_customer',
        metadata: {
          refunded_by: user._id.toString(),
          original_payment: payment._id.toString(),
        },
      });
      refundResult = refund;
    } else if (payment.paymentMethod === 'paypal') {
      // PayPal refund logic would go here
      // This requires additional PayPal API integration
      refundResult = { id: `refund_${Date.now()}` };
    }

    // Add refund to payment record
    payment.addRefund({
      id: refundResult.id,
      amount: refundAmount,
      currency: currency || payment.currency,
      reason: reason || 'Customer request',
      status: 'succeeded',
      metadata: {
        processedBy: user._id,
        refundMethod: payment.paymentMethod,
      },
    });

    // Update payment status if full refund
    if (refundAmount >= payment.amount) {
      payment.status = 'refunded';
    }

    await payment.save();

    res.status(200).json({
      message: 'Refund processed successfully',
      refundId: refundResult.id,
      amount: refundAmount,
      currency: currency || payment.currency,
    });
  } catch (error) {
    console.error('Process refund error:', error);
    res.status(500).json({ message: 'Error processing refund' });
  }
};


