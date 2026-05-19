import mongoose from "mongoose";

const orderSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    orderItems: [
      {
        name: { type: String, required: true },
        qty: { type: Number, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: "Product",
        },
        // Deal information for tracking discounts
        dealId: { type: mongoose.Schema.Types.ObjectId, ref: "Deal" },
        dealType: { type: String, enum: ['hot', 'daily', 'sale'] },
        discountType: { type: String, enum: ['percent', 'fixed'] },
        discountValue: { type: Number },
        originalPrice: { type: Number }, // Original price before discount
      },
    ],
    shippingAddress: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
      phone: { type: String, required: true },
    },
    // Enhanced payment information
    paymentMethod: {
      type: String,
      required: true,
      enum: ['stripe', 'paypal', 'apple_pay', 'google_pay', 'cod'],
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
    stripeSessionId: { type: String },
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
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: ['unpaid', 'pending', 'processing', 'completed', 'failed', 'refunded'],
      default: 'unpaid',
    },
    orderStatus: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    itemsPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    taxPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    shippingPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    // Original prices in base currency (USD)
    originalItemsPrice: { type: Number },
    originalTaxPrice: { type: Number },
    originalShippingPrice: { type: Number },
    originalTotalPrice: { type: Number },
    isPaid: {
      type: Boolean,
      required: true,
      default: false,
    },
    paidAt: {
      type: Date,
    },
    isDelivered: {
      type: Boolean,
      required: true,
      default: false,
    },
    deliveredAt: {
      type: Date,
    },
    trackingNumber: {
      type: String,
    },
    shippingMethod: {
      type: String,
      enum: ['standard', 'express', 'priority'],
      default: 'standard',
    },
    estimatedDelivery: {
      type: Date,
    },
    notes: {
      type: String,
    },
    // Enhanced order tracking
    statusHistory: [{
      status: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      notes: String,
    }],
    // Fraud prevention
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    ipAddress: String,
    userAgent: String,
    deviceFingerprint: String,
    // Analytics and marketing
    metadata: {
      source: String, // 'web', 'mobile', 'api'
      campaign: String,
      affiliate: String,
      utm_source: String,
      utm_medium: String,
      utm_campaign: String,
      referrer: String,
    },
    // Customer service
    customerNotes: String,
    internalNotes: String,
    // Returns and refunds
    returnRequested: { type: Boolean, default: false },
    returnReason: String,
    returnNotes: String,
    refundAmount: { type: Number, default: 0 },
    refundReason: String,
  },
  {
    timestamps: true,
  }
);

// Add validation for payment status changes
orderSchema.pre('save', async function (next) {
  // Track status changes
  if (this.isModified('orderStatus') || this.isModified('paymentStatus')) {
    const statusChange = {
      status: this.orderStatus,
      timestamp: new Date(),
      notes: `Status changed to ${this.orderStatus}`,
    };
    if (!this.statusHistory) {
      this.statusHistory = [];
    }
    this.statusHistory.push(statusChange);
  }

  if (this.isModified('paymentStatus') && this.paymentStatus === 'completed' && this.paymentResult && this.stripeSessionId) {
    try {
      const Payment = this.model('Payment');
      const payment = await Payment.findOne({ stripeSessionId: this.stripeSessionId });
      if (payment) {
        // Validate currency
        if (payment.currency !== this.currency) {
          this.internalNotes = (this.internalNotes || '') + `\nCurrency mismatch: payment ${payment.currency}, order ${this.currency}`;
        }
        // Validate totals
        const tolerance = 0.05;
        if (Math.abs(payment.amount - this.totalPrice) > tolerance) {
          this.internalNotes = (this.internalNotes || '') + `\nTotal mismatch: payment ${payment.amount}, order ${this.totalPrice}`;
        }
      }
    } catch (err) {
      this.internalNotes = (this.internalNotes || '') + `\nPayment validation error: ${err.message}`;
    }
  }

  // Handle currency conversion
  if (this.currency === 'USD') {
    this.originalItemsPrice = this.itemsPrice;
    this.originalTaxPrice = this.taxPrice;
    this.originalShippingPrice = this.shippingPrice;
    this.originalTotalPrice = this.totalPrice;
    this.exchangeRate = 1.0;
  }

  if (this.isModified('paymentStatus')) {
    if (this.paymentStatus === 'completed') {
      this.isPaid = true;
      this.paidAt = new Date();
    } else if (this.paymentStatus === 'unpaid' || this.paymentStatus === 'failed') {
      this.isPaid = false;
      this.paidAt = undefined;
    }
  }

  next();
});

// Add indexes for better query performance
orderSchema.index({ user: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ currency: 1 });
orderSchema.index({ 'paymentResult.transaction_id': 1 });
orderSchema.index({ stripeSessionId: 1 });
orderSchema.index({ trackingNumber: 1 });
orderSchema.index({ 'metadata.source': 1 });
orderSchema.index({ 'metadata.campaign': 1 });

// Virtual for formatted total
orderSchema.virtual('formattedTotal').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency,
  }).format(this.totalPrice);
});

// Instance methods
orderSchema.methods.updateStatus = function(newStatus, updatedBy, notes) {
  this.orderStatus = newStatus;
  this.statusHistory.push({
    status: newStatus,
    timestamp: new Date(),
    updatedBy,
    notes,
  });
  return this.save();
};

orderSchema.methods.markAsPaid = function(paymentResult) {
  this.paymentStatus = 'completed';
  this.isPaid = true;
  this.paidAt = new Date();
  this.paymentResult = { ...this.paymentResult, ...paymentResult };
  return this.save();
};

orderSchema.methods.requestReturn = function(reason, notes) {
  this.returnRequested = true;
  this.returnReason = reason;
  this.returnNotes = notes;
  return this.save();
};

const Order = mongoose.model("Order", orderSchema);

export default Order; 