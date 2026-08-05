import { randomUUID } from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { serialize } from 'cookie';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import ROUTES from '@/common/routes';
import { ServerSideHttpClient } from '@/services/network/server-side-http-client';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const CREATE_PAYMENT_INTENT_MUTATION = `
  mutation CreatePaymentIntent($paymentIntentInput: PaymentIntentInput!) {
    createPaymentIntent(paymentIntentInput: $paymentIntentInput) {
      intentId
      clientSecret
    }
  }
`;

export const STRIPE_SESSION_COOKIE = 'stripe_session';
export const STRIPE_IDEMPOTENCY_COOKIE = 'stripe_idempotency_key';

export type StripeSessionPayload = {
  intentId?: string;
  clientSecret?: string;
  walletId?: string;
  amount: string;
  mode?: 'payment' | 'offsite_setup';
};

const cookieBase = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
});

export const setStripeCookie = (res: NextApiResponse, value: StripeSessionPayload) => {
  res.setHeader(
    'Set-Cookie',
    serialize(STRIPE_SESSION_COOKIE, JSON.stringify(value), { ...cookieBase(), maxAge: 30 * 60 }),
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
  const idempotencyKey = randomUUID();
  const accountId = req.cookies[ACCOUNT_ID_COOKIE];

  logger.info(
    `Creating payment intent for wallet ${rawWalletId} with amount ${rawAmount} and idempotencyKey=${idempotencyKey}`,
  );

  const httpClient = new ServerSideHttpClient({
    accessToken: authToken,
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
  }).httpClient;

  const callGraphQL = async () => {
    const response = await httpClient.post(
      '/graphql',
      {
        query: CREATE_PAYMENT_INTENT_MUTATION,
        variables: {
          paymentIntentInput: {
            walletId: rawWalletId,
            amount: Number(rawAmount),
            idempotencyKey,
          },
        },
      },
      {
        headers: { 'X-Account-Id': accountId },
      },
    );
    const paymentIntent = response.data?.data?.createPaymentIntent;
    if (!paymentIntent) {
      throw new Error(response.data?.errors?.[0]?.message || 'Failed to create payment intent. Please try again.');
    }
    return paymentIntent;
  };

  try {
    let paymentIntent;
    try {
      paymentIntent = await callGraphQL();
    } catch (firstError: any) {
      logger.warn(
        `First attempt failed for wallet ${rawWalletId} & idempotencyKey=${idempotencyKey}, retrying in 1s... error: ${firstError?.message}`,
      );
      await new Promise(resolve => setTimeout(resolve, 3000));
      paymentIntent = await callGraphQL();
    }

    logger.info(`Payment intent created: ${paymentIntent.intentId}`);

    res.setHeader('Set-Cookie', [
      serialize(
        STRIPE_SESSION_COOKIE,
        JSON.stringify({
          intentId: paymentIntent.intentId,
          clientSecret: paymentIntent.clientSecret,
          walletId: rawWalletId,
          amount: rawAmount,
        }),
        { ...cookieBase(), maxAge: 30 * 60 },
      ),
      serialize(STRIPE_IDEMPOTENCY_COOKIE, '', { ...cookieBase(), maxAge: 0 }),
    ]);

    return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.PAYMENT}`);
  } catch (error: any) {
    const errMsg =
      error?.message ||
      error?.data?.errors?.[0]?.message ||
      'Failed to initiate payment. Please try again.';
    logger.error(`Stripe error: ${errMsg} for idempotencyKey=${idempotencyKey}`, error);
    return res.redirect(
      302,
      `${BASE_PATH}${ROUTES.WALLET.BASE}/${rawWalletId}?paymentError=${encodeURIComponent(errMsg)}`,
    );
  }
}
