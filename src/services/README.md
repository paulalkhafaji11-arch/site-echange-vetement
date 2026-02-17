Payment services
----------------

This folder contains the payment service abstraction and provider adapters.

How it works
- `paymentService.js` exports a small set of methods (`createPayment`, `retrievePayment`, `refundPayment`, `handleWebhook`) and delegates to the provider configured with `PAYMENT_PROVIDER`.
- `providers/stripeProvider.js` is a minimal adapter for Stripe. It requires the `stripe` package at runtime so there is no hard dependency if you don't enable Stripe yet.

Enable Stripe
1. Set `PAYMENT_PROVIDER=stripe` in your `.env`.
2. Add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` to your env.
3. Install the Stripe package:

```bash
npm install stripe
```

Notes
- The adapter is intentionally minimal — it returns provider-specific raw objects in `.raw` when useful. Wrap provider responses in services/controllers for API-level normalization.
- Consider using background jobs to reconcile payments and process webhooks reliably.
