import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import ROUTES from '@/common/routes';
import {
  setStripeCookie,
  StripeSessionPayload,
} from '@/pages/api/stripe/create-payment-intent';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
const GRAPHQL_ENDPOINT = `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`;

const CREATE_OFFSITE_PAYMENT_SETUP_MUTATION = `
  mutation CreateOffsitePaymentSetup {
    createOffsitePaymentSetup {
      intentId
      clientSecret
    }
  }
`;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!authToken) return res.redirect(302, `${BASE_PATH}${ROUTES.AUTH.LOGIN}`);

  const rawAmount = String(req.body.amount ?? '');

  if (!/^\d+(\.\d{1,2})?$/.test(rawAmount)) {
    return res.status(400).json({ message: 'Missing required parameters or invalid format' });
  }

  try {
    logger.info(`Creating offsite payment setup with amount ${rawAmount}`);

    const accountId = req.cookies[ACCOUNT_ID_COOKIE];

    const response = await axios.post(
      GRAPHQL_ENDPOINT,
      {
        query: CREATE_OFFSITE_PAYMENT_SETUP_MUTATION,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'X-Account-Id': accountId,
        },
      },
    );

    const setup = response.data?.data?.createOffsitePaymentSetup;

    if (!setup?.intentId || !setup?.clientSecret) {
      logger.error(response.data?.errors?.[0]?.message || 'Error creating offsite payment setup');
      return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.ADD_WALLET}?kind=OFFSITE`);
    }

    logger.info(`Offsite payment setup created: ${setup.intentId}`);

    const session: StripeSessionPayload = {
      intentId: setup.intentId,
      clientSecret: setup.clientSecret,
      amount: rawAmount,
      mode: 'offsite_setup',
    };

    setStripeCookie(res, session);

    return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.OFFSITE_SETUP}`);
  } catch (error: any) {
    logger.error(`Offsite stripe setup error: ${error.message}`, error);
    return res.redirect(302, `${BASE_PATH}${ROUTES.WALLET.ADD_WALLET}?kind=OFFSITE`);
  }
}
