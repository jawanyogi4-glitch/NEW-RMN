import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import {
  clearStripeCookie,
  STRIPE_SESSION_COOKIE,
  StripeSessionPayload,
} from '@/pages/api/stripe/create-payment-intent';

const GRAPHQL_ENDPOINT = `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`;
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 10;

const POLL_PAYMENT_STATUS_QUERY = `
  query PollPaymentStatus($paymentIntentId: String!) {
    pollPaymentStatus(paymentIntentId: $paymentIntentId) {
      status
      walletId
    }
  }
`;

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const parseStripeSession = (rawSession?: string): StripeSessionPayload | null => {
  if (!rawSession) return null;
  try {
    const session = JSON.parse(rawSession) as StripeSessionPayload;
    if (!session.walletId || !session.intentId) return null;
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

  const { intentId, walletId } = session;
  const accountId = req.cookies[ACCOUNT_ID_COOKIE];

  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
    try {
      const response = await axios.post(
        GRAPHQL_ENDPOINT,
        {
          query: POLL_PAYMENT_STATUS_QUERY,
          variables: { paymentIntentId: intentId },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'X-Account-Id': accountId,
          },
        },
      );

      const pollData = response.data?.data?.pollPaymentStatus;
      logger.info(`Payment status response: ${JSON.stringify(pollData)}`);
      const status = pollData?.status;
      if (status === 'COMPLETED') {
        clearStripeCookie(res);
        return res.status(200).json({ success: true, walletId });
      }

      if (status === 'FAILED') {
        clearStripeCookie(res);
        return res.status(402).json({ message: pollData?.message || 'Payment failed', walletId });
      }
    } catch (error: any) {
      logger.error(`Poll attempt ${attempt + 1} failed: ${error.message}`);
    }

    if (attempt < MAX_POLL_ATTEMPTS - 1) {
      await sleep(POLL_INTERVAL_MS);
    }
  }

  clearStripeCookie(res);
  return res.status(504).json({ message: 'Payment status timed out. Please check your wallet balance.' });
}
