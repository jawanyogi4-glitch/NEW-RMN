import type { NextApiRequest, NextApiResponse } from 'next';
import { setCookie } from 'cookies-next';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, NAVIOS_TOKEN_COOKIE } from '@/common/constants';
import environments from '@/common/environments';

type NaviOSAuthResponse = {
  access_token: string;
};

type ApiResponse = {
  success: boolean;
  token?: string;
  message?: string;
};

/**
 * Protected API endpoint to refresh NaviOS authentication token
 * This endpoint is called when chat agent API returns 401 unauthorized
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!authToken) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const { NAVIOS_EMAIL, NAVIOS_PASSWORD, NAVIOS_BASE_URL } = environments;

  if (!NAVIOS_EMAIL || !NAVIOS_PASSWORD || !NAVIOS_BASE_URL) {
    logger.error('NaviOS credentials not configured in environment variables');
    return res.status(500).json({
      success: false,
      message: 'NaviOS credentials not configured',
    });
  }

  try {
    const authResponse = await fetch(`${NAVIOS_BASE_URL}/rbac/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: NAVIOS_EMAIL,
        password: NAVIOS_PASSWORD,
        new_session: false,
      }),
    });

    if (!authResponse.ok) {
      logger.error(`NaviOS auth failed with status ${authResponse.status}`);
      return res.status(authResponse.status).json({
        success: false,
        message: 'Failed to authenticate with NaviOS',
      });
    }

    const authData: NaviOSAuthResponse = await authResponse.json();

    if (!authData.access_token) {
      logger.error('NaviOS auth response missing access_token');
      return res.status(500).json({
        success: false,
        message: 'Invalid response from NaviOS',
      });
    }

    logger.info('Successfully refreshed NaviOS access token');

    setCookie(NAVIOS_TOKEN_COOKIE, authData.access_token, {
      req,
      res,
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    logger.info(`Cookie '${NAVIOS_TOKEN_COOKIE}' set with token length: ${authData.access_token.length}`);

    return res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
    });
  } catch (error: any) {
    const errorMessage = error.message || 'Error refreshing NaviOS token';
    logger.error(`NaviOS token refresh error: ${errorMessage}`, error);

    return res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
}
