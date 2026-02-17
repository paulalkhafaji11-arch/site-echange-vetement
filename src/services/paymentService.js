const config = require('../config');

// Pluggable providers
const providers = {
  stripe: require('./providers/stripeProvider')
};

const providerName = process.env.PAYMENT_PROVIDER || 'none';
const provider = providers[providerName];

if (!provider) {
  // fallback stub provider that throws helpful errors when used
  module.exports = {
    createPayment: async () => {
      throw new Error('No payment provider configured. Set PAYMENT_PROVIDER=stripe and configure STRIPE_SECRET_KEY');
    },
    retrievePayment: async () => {
      throw new Error('No payment provider configured.');
    },
    refundPayment: async () => {
      throw new Error('No payment provider configured.');
    },
    handleWebhook: async () => {
      throw new Error('No payment provider configured.');
    }
  };
} else {
  module.exports = {
    createPayment: (opts) => provider.createPayment(opts),
    retrievePayment: (id) => provider.retrievePayment(id),
    refundPayment: (id, opts) => provider.refundPayment(id, opts),
    handleWebhook: (req, rawBody) => provider.handleWebhook(req, rawBody)
  };
}
