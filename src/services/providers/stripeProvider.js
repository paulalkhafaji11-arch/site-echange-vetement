/**
 * Minimal Stripe provider adapter.
 * - Attempts to require the `stripe` package at runtime.
 * - Exposes createPayment / retrievePayment / refundPayment / handleWebhook.
 *
 * To enable: set `PAYMENT_PROVIDER=stripe` and `STRIPE_SECRET_KEY` in env, and `npm install stripe`.
 */

const config = require('../../../src/config');

let stripeClient = null;

function getStripe() {
  if (stripeClient) return stripeClient;
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY not set. Install stripe and configure STRIPE_SECRET_KEY');
  }
  try {
    // require at runtime to avoid hard dependency if not used yet
    const Stripe = require('stripe');
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2020-08-27' });
    return stripeClient;
  } catch (err) {
    throw new Error('Stripe package not installed. Run `npm install stripe` to enable stripe provider.');
  }
}

exports.createPayment = async ({ amount, currency = 'eur', metadata = {} } = {}) => {
  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency,
    metadata
  });
  return { id: paymentIntent.id, clientSecret: paymentIntent.client_secret, raw: paymentIntent };
};

exports.retrievePayment = async (id) => {
  const stripe = getStripe();
  return stripe.paymentIntents.retrieve(id);
};

exports.refundPayment = async (paymentIntentId, { amount } = {}) => {
  const stripe = getStripe();
  // create a refund on the PaymentIntent's charge
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  const chargeId = (pi.charges && pi.charges.data && pi.charges.data[0] && pi.charges.data[0].id) || null;
  if (!chargeId) throw new Error('No charge found for payment intent');
  const refund = await stripe.refunds.create({ charge: chargeId, amount });
  return refund;
};

exports.handleWebhook = async (req, rawBody) => {
  // rawBody should be the raw request body buffer
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET not configured');
  const Stripe = require('stripe');
  const stripe = getStripe();
  const signature = req.headers['stripe-signature'];
  const event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  return event;
};
