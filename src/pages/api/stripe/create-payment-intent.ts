import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { serialize } from 'cookie';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import ROUTES from '@/common/routes';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
const GRAPHQL_ENDPOINT = `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`;

const CREATE_PAYMENT_INTENT_MUTATION = `
  mutation CreatePaymentIntent($paymentIntentInput: PaymentIntentInput!) {
    createPaymentIntent(paymentIntentInput: $paymentIntentInput) {
      intentId
      clientSecret
    }
  }
`;

export const STRIPE_SESSION_COOKIE = 'stripe_session';
export type StripeSessionPayload = {
  intentId?: string;
  clientSecret?: string;
  walletId: string;
  amount: string;
};

export const setStripeCookie = (res: NextApiResponse, value: StripeSessionPayload) => {
  res.setHeader(
    'Set-Cookie',
    serialize(STRIPE_SESSION_COOKIE, JSON.stringify(value), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 60,
      path: '/',
    }),
  );
};

export const clearStripeCookie = (res: NextApiResponse) => {
  res.setHeader(
    'Set-Cookie',
    serialize(STRIPE_SESSION_COOKIE, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/',
    }),
  );
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!authToken) return res.redirect(302, `${BASE_PATH}${ROUTES.AUTH.LOGIN}`);

  const rawAmount = String(req.body.amount ?? '');
  const rawWalletId = String(req.body.walletId ?? '');
  const gatewayType = String(req.body.gatewayType ?? '');

  if (!/^\d+(\.\d{1,2})?$/.test(rawAmount) || !/^\d+$/.test(rawWalletId)) {
    return res.status(400).json({ message: 'Missing required parameters or invalid format' });
    // return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.BASE}`);
  }

  if (gatewayType !== 'stripe') {
    setStripeCookie(res, { walletId: rawWalletId, amount: rawAmount });
    return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.PAYMENT}`);
  }
  try {
    logger.info(`Creating payment intent for wallet ${rawWalletId} with amount ${rawAmount}`);

    const accountId = req.cookies[ACCOUNT_ID_COOKIE];

    const response = await axios.post(
      GRAPHQL_ENDPOINT,
      {
        query: CREATE_PAYMENT_INTENT_MUTATION,
        variables: {
          paymentIntentInput: {
            walletId: rawWalletId,
            amount: Number(rawAmount),
          },
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'X-Account-Id': accountId,
        },
      },
    );

    const paymentIntent = response.data?.data?.createPaymentIntent;

    if (!paymentIntent) {
      logger.error(response.data?.errors?.[0]?.message || 'Error creating payment intent');
      return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.BASE}`);
    }

    logger.info(`Payment intent created: ${paymentIntent.intentId}`);

    setStripeCookie(res, {
      intentId: paymentIntent.intentId,
      clientSecret: paymentIntent.clientSecret,
      walletId: rawWalletId,
      amount: rawAmount,
    });

    return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.PAYMENT}`);
  } catch (error: any) {
    logger.error(`Stripe error: ${error.message}`, error);
    return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.BASE}`);
  }
}
