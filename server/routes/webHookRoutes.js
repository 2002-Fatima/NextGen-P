import express from 'express';
import Stripe from 'stripe';
import Order from '../models/orderModel.js';
import Payment from '../models/paymentModel.js';
import { convertCurrency } from '../utils/currencyUtils.js';

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle different event types
  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutSessionCompleted(event.data.object);
      break;
    
    case 'payment_intent.succeeded':
      await handlePaymentIntentSucceeded(event.data.object);
      break;
    
    case 'payment_intent.payment_failed':
      await handlePaymentIntentFailed(event.data.object);
      break;
    
    case 'charge.refunded':
      await handleChargeRefunded(event.data.object);
      break;
    
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  res.status(200).send('Webhook received');
});

// Handle successful checkout session
async function handleCheckoutSessionCompleted(session) {
  try {
    console.log('✅ Processing checkout.session.completed:', session.id);
    // Find the payment record
    const payment = await Payment.findOne({ stripeSessionId: session.id });
    if (!payment) {
      console.error('❌ Payment record not found for session:', session.id);
      return;
    }
    // Deep validation: try to find linked order and cross-check
    let order = null;
    if (payment.order) {
      order = await Order.findById(payment.order);
    }
    // If no order, try to reconstruct from session metadata
    if (!order && session.metadata && session.metadata.userId) {
      // Optionally, try to find order by userId and sessionId
      order = await Order.findOne({ stripeSessionId: session.id, user: session.metadata.userId });
    }
    // Validate currency and totals if order found
    if (order) {
      const tolerance = 0.05;
      if (order.currency !== payment.currency) {
        payment.addError({ code: 'currency_mismatch', message: `Order currency (${order.currency}) does not match payment currency (${payment.currency})` });
        payment.addFraudFlag({ type: 'currency', severity: 'high', description: 'Currency mismatch between order and payment' });
        payment.status = 'flagged';
        await payment.save();
        return;
      }
      if (Math.abs(order.totalPrice - payment.amount) > tolerance) {
        payment.addError({ code: 'total_mismatch', message: `Order total (${order.totalPrice}) does not match payment amount (${payment.amount})` });
        payment.addFraudFlag({ type: 'total', severity: 'high', description: 'Total mismatch between order and payment' });
        payment.status = 'flagged';
        await payment.save();
        return;
      }
    }
    // Update payment status
    payment.status = 'completed';
    payment.paymentResult = {
      id: session.payment_intent,
      status: 'succeeded',
      email_address: session.customer_details?.email,
      transaction_id: session.payment_intent,
      payment_method_details: {
        type: 'stripe',
        card_brand: session.payment_method_types?.[0],
      },
      billing_details: {
        name: session.customer_details?.name,
        email: session.customer_details?.email,
        address: session.customer_details?.address,
      },
    };

    // Add webhook event
    payment.addWebhookEvent({
      id: session.id,
      type: 'checkout.session.completed',
    });

    await payment.save();

    // Create order from session metadata
    if (session.metadata) {
      const cartItems = JSON.parse(session.metadata.cart || '[]');
      const shippingAddress = JSON.parse(session.metadata.shipping || '{}');
      const userId = session.metadata.userId;
      const currency = session.metadata.currency || 'USD';
      const exchangeRate = parseFloat(session.metadata.exchangeRate || '1.0');
      const originalAmount = parseFloat(session.metadata.originalAmount || session.amount_total / 100);

      if (cartItems.length > 0 && shippingAddress && userId) {
        const orderItems = cartItems.map(item => ({
          name: item.name,
          qty: item.qty,
          image: item.image,
          price: item.salePrice || item.price,
          product: item._id,
          dealId: item.dealId,
          dealType: item.dealType,
          discountType: item.discountType,
          discountValue: item.discountValue,
          originalPrice: item.price,
        }));

        // Calculate prices
        const itemsPrice = orderItems.reduce((acc, item) => acc + item.price * item.qty, 0);
        const taxPrice = Number((session.amount_total / 100 - itemsPrice).toFixed(2));
        const shippingPrice = 0; // Already included in total
        const totalPrice = session.amount_total / 100;

        const newOrder = new Order({
          user: userId,
          orderItems,
          shippingAddress,
          paymentMethod: session.metadata.paymentMethod || 'stripe',
          currency,
          exchangeRate,
          originalItemsPrice: currency === 'USD' ? itemsPrice : itemsPrice / exchangeRate,
          originalTaxPrice: currency === 'USD' ? taxPrice : taxPrice / exchangeRate,
          originalShippingPrice: currency === 'USD' ? shippingPrice : shippingPrice / exchangeRate,
          originalTotalPrice: currency === 'USD' ? totalPrice : originalAmount,
          itemsPrice,
          taxPrice,
          shippingPrice,
          totalPrice,
          isPaid: true,
          paidAt: new Date(),
          paymentStatus: 'completed',
          orderStatus: 'processing',
          paymentResult: payment.paymentResult,
          stripeSessionId: session.id,
          metadata: {
            source: 'webhook',
            webhookEvent: 'checkout.session.completed',
          },
        });

        await newOrder.save();
        
        // Link payment to order
        payment.order = newOrder._id;
        await payment.save();

        console.log('✅ Order created after successful payment:', newOrder._id);
      }
    }
  } catch (error) {
    console.error('❌ Error processing checkout.session.completed:', error);
  }
}

// Handle successful payment intent
async function handlePaymentIntentSucceeded(paymentIntent) {
  try {
    console.log('✅ Processing payment_intent.succeeded:', paymentIntent.id);
    const payment = await Payment.findOne({ paymentIntentId: paymentIntent.id });
    if (!payment) {
      console.error('❌ Payment record not found for payment intent:', paymentIntent.id);
      return;
    }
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
        return;
      }
      if (Math.abs(order.totalPrice - payment.amount) > tolerance) {
        payment.addError({ code: 'total_mismatch', message: `Order total (${order.totalPrice}) does not match payment amount (${payment.amount})` });
        payment.addFraudFlag({ type: 'total', severity: 'high', description: 'Total mismatch between order and payment' });
        payment.status = 'flagged';
        await payment.save();
        return;
      }
    }
    // Update payment status
    payment.status = 'completed';
    payment.paymentResult = {
      id: paymentIntent.id,
      status: 'succeeded',
      email_address: paymentIntent.receipt_email,
      transaction_id: paymentIntent.latest_charge,
      payment_method_details: {
        type: 'stripe',
        card_brand: paymentIntent.payment_method_details?.card?.brand,
        card_last4: paymentIntent.payment_method_details?.card?.last4,
        card_country: paymentIntent.payment_method_details?.card?.country,
      },
      billing_details: {
        name: paymentIntent.billing_details?.name,
        email: paymentIntent.billing_details?.email,
        phone: paymentIntent.billing_details?.phone,
        address: paymentIntent.billing_details?.address,
      },
    };

    payment.addWebhookEvent({
      id: paymentIntent.id,
      type: 'payment_intent.succeeded',
    });

    await payment.save();

    // Update order if exists
    if (payment.order) {
      await Order.findByIdAndUpdate(payment.order, {
        isPaid: true,
        paidAt: new Date(),
        paymentStatus: 'completed',
        paymentResult: payment.paymentResult,
      });
    }

    console.log('✅ Payment marked as completed:', payment._id);
  } catch (error) {
    console.error('❌ Error processing payment_intent.succeeded:', error);
  }
}

// Handle failed payment intent
async function handlePaymentIntentFailed(paymentIntent) {
  try {
    console.log('❌ Processing payment_intent.payment_failed:', paymentIntent.id);

    const payment = await Payment.findOne({ paymentIntentId: paymentIntent.id });
    if (!payment) {
      console.error('❌ Payment record not found for payment intent:', paymentIntent.id);
      return;
    }

    payment.status = 'failed';
    payment.paymentResult = {
      id: paymentIntent.id,
      status: 'failed',
      last_payment_error: paymentIntent.last_payment_error?.message,
    };

    payment.addWebhookEvent({
      id: paymentIntent.id,
      type: 'payment_intent.payment_failed',
    });

    await payment.save();

    console.log('❌ Payment marked as failed:', payment._id);
  } catch (error) {
    console.error('❌ Error processing payment_intent.payment_failed:', error);
  }
}

// Handle charge refunded
async function handleChargeRefunded(charge) {
  try {
    console.log('🔄 Processing charge.refunded:', charge.id);

    const payment = await Payment.findOne({ 
      'paymentResult.transaction_id': charge.payment_intent 
    });
    
    if (!payment) {
      console.error('❌ Payment record not found for charge:', charge.id);
      return;
    }

    const refundAmount = charge.amount_refunded / 100;
    
    payment.addRefund({
      refundId: charge.refunds?.data?.[0]?.id || charge.id,
      amount: refundAmount,
      reason: 'Customer request',
      status: 'succeeded',
    });

    await payment.save();

    // Update order if exists
    if (payment.order) {
      await Order.findByIdAndUpdate(payment.order, {
        refundAmount: refundAmount,
        refundReason: 'Customer request',
      });
    }

    console.log('🔄 Refund processed:', payment._id);
  } catch (error) {
    console.error('❌ Error processing charge.refunded:', error);
  }
}

export default router;




