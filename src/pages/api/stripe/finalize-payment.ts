import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { WalletPaymentMethod } from 'types';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import {
  clearStripeCookie,
  STRIPE_SESSION_COOKIE,
  StripeSessionPayload,
} from '@/pages/api/stripe/create-payment-intent';

const GRAPHQL_ENDPOINT = `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`;

const UPDATE_WALLET_BALANCE_MUTATION = `
  mutation UpdateWalletBalance($id: ID!, $walletBalanceInput: WalletBalanceInput!) {
    updateWalletBalance(id: $id, wallet: $walletBalanceInput) {
      id
    }
  }
`;

const parseStripeSession = (rawSession?: string): StripeSessionPayload | null => {
  if (!rawSession) return null;

  try {
    const session = JSON.parse(rawSession) as StripeSessionPayload;
    if (!session.walletId || !session.amount || !session.intentId) return null;
    return session;
  } catch {
    return null;
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!authToken) return res.status(401).json({ message: 'Unauthorized' });

  const session = parseStripeSession(req.cookies[STRIPE_SESSION_COOKIE]);
  if (!session) {
    clearStripeCookie(res);
    return res.status(400).json({ message: 'Payment session is missing or invalid' });
  }

  try {
    const accountId = req.cookies[ACCOUNT_ID_COOKIE];

    await axios.post(
      GRAPHQL_ENDPOINT,
      {
        query: UPDATE_WALLET_BALANCE_MUTATION,
        variables: {
          id: session.walletId,
          walletBalanceInput: {
            paymentMethod: WalletPaymentMethod.CreditCard,
            actionType: 'FUNDS_ADDED_WITH_CREDIT_CARD',
            amount: Number(session.amount) || 0,
            paymentServiceToken: session.intentId,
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

    clearStripeCookie(res);
    return res.status(200).json({ success: true, walletId: session.walletId });
  } catch (error: any) {
    logger.error(`Stripe finalize error: ${error.message}`, error);

    const graphQlError = error?.response?.data?.errors?.[0]?.message || error?.message || '';
    logger.error(`Stripe finalize GraphQL error: ${graphQlError}`);
    clearStripeCookie(res);

    // The backend rejects a replayed intent with a ConflictException whose message is
    // "Payment Order <token> exists with status: COMPLETED". That means the wallet was
    // already credited for this intent, so report success instead of a failure.
    if (/exists with status:\s*COMPLETED/.test(String(graphQlError))) {
      return res.status(200).json({ success: true, walletId: session.walletId });
    }

    return res.status(500).json({ message: 'Payment finalization failed', walletId: session.walletId });
  }
}
