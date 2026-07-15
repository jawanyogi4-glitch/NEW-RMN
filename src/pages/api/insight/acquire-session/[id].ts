import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';
import { insecureHttpsAgent } from '@/pages/api/insight/_lib/insecure-agent';

const INSIGHT_API_BASE_URL = process.env.INSIGHT_API_BASE_URL;
const INSIGHT_API_KEY = process.env.INSIGHT_API_KEY;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!req.cookies[ACCESS_TOKEN_COOKIE]) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  if (!INSIGHT_API_BASE_URL || !INSIGHT_API_KEY) {
    logger.error('INSIGHT_API_BASE_URL or INSIGHT_API_KEY is not configured');
    return res.status(500).json({ error: 'Insight API not configured' });
  }

  const { id } = req.query;
  const { userId, accountId, filters } = (req.body || {}) as {
    userId?: string;
    accountId?: string;
    filters?: Record<string, string>;
  };

  if (!userId || !accountId) {
    return res.status(400).json({ error: 'userId and accountId are required' });
  }

  const userAgent = req.headers['user-agent'];
  if (!userAgent) {
    return res.status(400).json({ error: 'user-agent header is required' });
  }

  try {
    const { data, status } = await axios.post(
      `${INSIGHT_API_BASE_URL}/client/acquire-embed-session/${encodeURIComponent(id as string)}`,
      filters || {},
      {
        headers: {
          'x-api-key': INSIGHT_API_KEY,
          'x-user-id': String(userId),
          'x-account-id': String(accountId),
          'user-agent': userAgent,
          'Content-Type': 'application/json',
        },
        httpsAgent: insecureHttpsAgent,
        validateStatus: () => true,
      },
    );
    return res.status(status).json(data);
  } catch (error) {
    logger.error({ error }, 'acquire-embed-session proxy failed');
    return res.status(502).json({
      data: null,
      message: error instanceof Error ? error.message : 'Failed to acquire embed session',
    });
  }
}
