import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: false,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
      enum: ['USD', 'AED', 'SAR', 'EUR'],
      default: 'USD',
    },
    exchangeRate: {
      type: Number,
      default: 1.0,
    },
    originalAmount: {
      type: Number, // Amount in base currency (USD)
      required: true,
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ['stripe', 'paypal', 'apple_pay', 'google_pay', 'cod'],
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled', 'flagged'],
      default: 'pending',
    },
    // Stripe specific fields
    paymentIntentId: {
      type: String,
      required: false,
    },
    stripeSessionId: {
      type: String,
    },
    // PayPal specific fields
    paypalOrderId: {
      type: String,
      required: false,
    },
    // Enhanced payment result with detailed information
    paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String },
      payer_id: { type: String },
      transaction_id: { type: String },
      payment_method_details: {
        type: { type: String },
        card_brand: { type: String },
        card_last4: { type: String },
        card_country: { type: String },
        card_funding: { type: String }, // credit, debit, prepaid
        card_network: { type: String }, // visa, mastercard, amex, etc.
      },
      billing_details: {
        name: { type: String },
        email: { type: String },
        phone: { type: String },
        address: {
          line1: { type: String },
          line2: { type: String },
          city: { type: String },
          state: { type: String },
          postal_code: { type: String },
          country: { type: String },
        },
      },
      // Additional payment details
      amount_received: { type: Number },
      amount_refunded: { type: Number },
      fee_amount: { type: Number },
      fee_currency: { type: String },
      processing_fee: { type: Number },
      tax_amount: { type: Number },
      shipping_amount: { type: Number },
    },
    // Webhook event tracking
    webhookEvents: [{
      id: { type: String, required: true },
      type: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      data: { type: mongoose.Schema.Types.Mixed },
    }],
    // Refund information
    refunds: [{
      id: { type: String, required: true },
      amount: { type: Number, required: true },
      currency: { type: String, required: true },
      reason: { type: String },
      status: { type: String, enum: ['pending', 'succeeded', 'failed'] },
      timestamp: { type: Date, default: Date.now },
      metadata: { type: mongoose.Schema.Types.Mixed },
    }],
    // Security and fraud prevention
    ipAddress: { type: String },
    userAgent: { type: String },
    deviceFingerprint: { type: String },
    riskScore: { type: Number, min: 0, max: 100, default: 0 },
    fraudFlags: [{
      type: { type: String },
      severity: { type: String, enum: ['low', 'medium', 'high'] },
      description: { type: String },
      timestamp: { type: Date, default: Date.now },
    }],
    // Compliance and audit
    complianceData: {
      kycVerified: { type: Boolean, default: false },
      amlCheck: { type: Boolean, default: false },
      sanctionsCheck: { type: Boolean, default: false },
      pepCheck: { type: Boolean, default: false },
      riskLevel: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    },
    // Analytics and marketing
    metadata: {
      source: String, // 'web', 'mobile', 'api'
      campaign: String,
      affiliate: String,
      utm_source: String,
      utm_medium: String,
      utm_campaign: String,
      referrer: String,
      landing_page: String,
      conversion_funnel: String,
    },
    // Customer service
    customerNotes: String,
    internalNotes: String,
    // Payment method specific data
    paymentMethodData: {
      // For Apple Pay
      applePayData: {
        paymentToken: String,
        transactionIdentifier: String,
        paymentMethod: String,
      },
      // For Google Pay
      googlePayData: {
        paymentToken: String,
        transactionId: String,
        paymentMethod: String,
      },
      // For COD
      codData: {
        deliveryConfirmation: Boolean,
        deliveryDate: Date,
        deliveryNotes: String,
        collectedAmount: Number,
      },
    },
    // Error tracking
    errors: [{
      code: { type: String },
      message: { type: String },
      timestamp: { type: Date, default: Date.now },
      resolved: { type: Boolean, default: false },
    }],
    // Performance metrics
    processingTime: { type: Number }, // in milliseconds
    retryCount: { type: Number, default: 0 },
    lastRetryAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ paymentMethod: 1, createdAt: -1 });
paymentSchema.index({ currency: 1, createdAt: -1 });
paymentSchema.index({ 'paymentResult.transaction_id': 1 });
paymentSchema.index({ stripeSessionId: 1 });
paymentSchema.index({ paypalOrderId: 1 });
paymentSchema.index({ ipAddress: 1 });

// Add webhook event method
paymentSchema.methods.addWebhookEvent = function(eventData) {
  this.webhookEvents.push({
    id: eventData.id,
    type: eventData.type,
    timestamp: new Date(),
    data: eventData.data || {},
  });
};

// Add refund method
paymentSchema.methods.addRefund = function(refundData) {
  this.refunds.push({
    id: refundData.id,
    amount: refundData.amount,
    currency: refundData.currency,
    reason: refundData.reason,
    status: refundData.status,
    timestamp: new Date(),
    metadata: refundData.metadata || {},
  });
};

// Add fraud flag method
paymentSchema.methods.addFraudFlag = function(flagData) {
  this.fraudFlags.push({
    type: flagData.type,
    severity: flagData.severity,
    description: flagData.description,
    timestamp: new Date(),
  });
};

// Add error method
paymentSchema.methods.addError = function(errorData) {
  this.errors.push({
    code: errorData.code,
    message: errorData.message,
    timestamp: new Date(),
    resolved: false,
  });
};

// Pre-save middleware for validation
paymentSchema.pre('save', async function(next) {
  // Validate currency conversion
  if (this.currency !== 'USD' && this.exchangeRate === 1.0) {
    this.addError({ code: 'currency_exchange', message: 'Non-USD currency with exchange rate of 1.0' });
  }

  // Update risk score based on fraud flags
  if (this.fraudFlags && this.fraudFlags.length > 0) {
    const highRiskFlags = this.fraudFlags.filter(flag => flag.severity === 'high').length;
    const mediumRiskFlags = this.fraudFlags.filter(flag => flag.severity === 'medium').length;
    this.riskScore = Math.min(100, (highRiskFlags * 30) + (mediumRiskFlags * 15));
  }

  // Deep validation if payment is being completed
  if (this.isModified('status') && this.status === 'completed' && this.order) {
    try {
      const Order = this.model('Order');
      const order = await Order.findById(this.order);
      if (!order) {
        this.addError({ code: 'order_not_found', message: 'Linked order not found' });
        this.addFraudFlag({ type: 'order', severity: 'high', description: 'Order not found for payment' });
        this.status = 'flagged';
        return next(new Error('Order not found for payment'));
      }
      // Validate currency
      if (order.currency !== this.currency) {
        this.addError({ code: 'currency_mismatch', message: `Order currency (${order.currency}) does not match payment currency (${this.currency})` });
        this.addFraudFlag({ type: 'currency', severity: 'high', description: 'Currency mismatch between order and payment' });
        this.status = 'flagged';
        return next(new Error('Currency mismatch between order and payment'));
      }
      // Validate totals (allow small tolerance)
      const tolerance = 0.05;
      if (Math.abs(order.totalPrice - this.amount) > tolerance) {
        this.addError({ code: 'total_mismatch', message: `Order total (${order.totalPrice}) does not match payment amount (${this.amount})` });
        this.addFraudFlag({ type: 'total', severity: 'high', description: 'Total mismatch between order and payment' });
        this.status = 'flagged';
        return next(new Error('Total mismatch between order and payment'));
      }
    } catch (err) {
      this.addError({ code: 'validation_error', message: err.message });
      this.status = 'flagged';
      return next(err);
    }
  }
  next();
});

// Virtual for total refunded amount
paymentSchema.virtual('totalRefunded').get(function() {
  return this.refunds
    .filter(refund => refund.status === 'succeeded')
    .reduce((total, refund) => total + refund.amount, 0);
});

// Virtual for net amount (original amount - refunds)
paymentSchema.virtual('netAmount').get(function() {
  return this.amount - this.totalRefunded;
});

// Static method to get payment analytics
paymentSchema.statics.getAnalytics = async function(filters = {}) {
  const matchStage = {};
  
  if (filters.dateFrom) matchStage.createdAt = { $gte: new Date(filters.dateFrom) };
  if (filters.dateTo) matchStage.createdAt = { ...matchStage.createdAt, $lte: new Date(filters.dateTo) };
  if (filters.status) matchStage.status = filters.status;
  if (filters.paymentMethod) matchStage.paymentMethod = filters.paymentMethod;
  if (filters.currency) matchStage.currency = filters.currency;
  
  const pipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        totalRefunded: { $sum: { $reduce: { input: '$refunds', initialValue: 0, in: { $add: ['$$value', '$$this.amount'] } } } },
        averageAmount: { $avg: '$amount' },
        successRate: {
          $avg: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        }
      }
    }
  ];
  
  return this.aggregate(pipeline);
};

// Add custom validation for required fields on completed status
paymentSchema.pre('validate', function(next) {
  if (this.status === 'completed') {
    if ((['stripe', 'apple_pay', 'google_pay'].includes(this.paymentMethod)) && !this.paymentIntentId) {
      return next(new Error('paymentIntentId is required for completed Stripe/Apple/Google Pay payments'));
    }
    if (this.paymentMethod === 'paypal' && !this.paypalOrderId) {
      return next(new Error('paypalOrderId is required for completed PayPal payments'));
    }
    if (!this.order) {
      return next(new Error('order is required for completed payments'));
    }
  }
  next();
});

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
 