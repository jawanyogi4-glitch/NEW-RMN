import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import logger from '@/common/logger';
import environments from '@/common/environments';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';

// Initialize Stripe with your secret key
const stripeSecretKey = environments.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!authToken) {
    return res.status(401).json({ error: 'UnAuthorized' });
  }

  if (!stripe) {
    logger.error('Stripe is not initialized. Missing STRIPE_SECRET_KEY');
    return res.status(500).json({
      message: 'Stripe is not configured properly. Please contact support.',
    });
  }

  try {
    const { amount, walletId, paymentMethodId } = req.body;

    if (!amount || !walletId || !paymentMethodId) {
      return res.status(400).json({ message: 'Missing required parameters' });
    }

    logger.info(`Creating payment intent for wallet ${walletId} with amount ${amount}`);

    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount), // Stripe expects amount in cents, already converted from client
      currency: 'usd',
      payment_method: paymentMethodId, // Attach the payment method to the intent
      // Store walletId in metadata for reference
      metadata: {
        walletId,
        integration: 'rmn-dashboard',
      },
      // Disable redirect-based payment methods
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never',
      },
      // Don't automatically confirm - let the backend handle confirmation
      confirm: false,
    });

    logger.info(`Payment intent created: ${paymentIntent.id}`);

    // Send publishable key and PaymentIntent details to client
    return res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error: any) {
    const errorMessage = error.message || 'Error creating payment intent';
    logger.error(`Stripe error: ${errorMessage}`, error);

    // Return appropriate error response
    return res.status(error.statusCode || 500).json({
      message: errorMessage,
      code: error.code || 'unknown_error',
    });
  }
}
