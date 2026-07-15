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

  const { userId, navigation_token, api_token } = (req.body || {}) as {
    userId?: string;
    navigation_token?: string;
    api_token?: string;
  };

  if (!userId) return res.status(400).json({ error: 'userId is required' });
  if (!navigation_token || !api_token) {
    return res.status(400).json({ error: 'navigation_token and api_token are required' });
  }

  const userAgent = req.headers['user-agent'];
  if (!userAgent) {
    return res.status(400).json({ error: 'user-agent header is required' });
  }

  try {
    const { data, status } = await axios.post(
      `${INSIGHT_API_BASE_URL}/client/generate-embed-tokens`,
      { navigation_token, api_token },
      {
        headers: {
          'x-api-key': INSIGHT_API_KEY,
          'x-user-id': String(userId),
          'user-agent': userAgent,
          'Content-Type': 'application/json',
        },
        httpsAgent: insecureHttpsAgent,
        validateStatus: () => true,
      },
    );
    return res.status(status).json(data);
  } catch (error) {
    logger.error('generate-embed-tokens proxy failed', error);
    return res.status(502).json({ error: 'Failed to refresh embed tokens' });
  }
}
