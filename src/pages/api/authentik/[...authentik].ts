import { NextApiRequest, NextApiResponse } from 'next';
import { deleteCookie, setCookie } from 'cookies-next';
import axios from 'axios';
import environments from '@/common/environments';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, COOKIES_KEYS } from '@/common/constants';
import { getAppBaseUrl } from '@/common/helpers';

interface AuthRequest extends NextApiRequest {}
interface AuthResponse extends NextApiResponse {}

export default async function handler(req: AuthRequest, res: AuthResponse) {
  const { query } = req;

  switch (query.authentik?.[0]) {
    case 'login':
      return login(req, res);
    case 'callback':
      return callback(req, res);
    case 'logout':
      return logout(req, res);
    default:
      res.status(404).json({ error: 'Not found' });
  }
}

async function login(req: AuthRequest, res: AuthResponse) {
  const clientId = environments.AUTHENTIK_CLIENT_ID;
  const redirectUri = encodeURIComponent(`${getAppBaseUrl()}/api/authentik/callback`);
  const scope = encodeURIComponent('openid profile email');
  const responseType = 'code';
  const authentikUrl = environments.AUTHENTIK_DOMAIN;

  // eslint-disable-next-line max-len
  const authorizationUrl = `${authentikUrl}/application/o/authorize/?client_id=${clientId}&response_type=${responseType}&scope=${scope}&redirect_uri=${redirectUri}`;
  res.redirect(authorizationUrl);
}

async function callback(req: AuthRequest, res: AuthResponse) {
  const code = req.query.code as String;

  if (!code) {
    return res.status(400).json({ error: 'Authorization code is missing' });
  }

  const data = new URLSearchParams();
  data.append('grant_type', 'authorization_code');
  data.append('code', code as string);
  data.append('redirect_uri', `${getAppBaseUrl()}/api/authentik/callback`);
  data.append('client_id', environments.AUTHENTIK_CLIENT_ID as string);
  data.append('client_secret', environments.AUTHENTIK_CLIENT_SECRET as string);

  try {
    const response = await axios.post(`${environments.AUTHENTIK_DOMAIN}/application/o/token/`, data.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const access_token = response.data.access_token;

    setCookie(ACCESS_TOKEN_COOKIE, access_token, { req, res, httpOnly: true });

    res.redirect(getAppBaseUrl());
  } catch (error) {
    logger.error(error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

async function logout(req: AuthRequest, res: AuthResponse) {
  try {
    COOKIES_KEYS.forEach(item => deleteCookie(item, { req, res }));

    let logoutUrl = `${getAppBaseUrl()}/login`;

    const authentikLogout = `${environments.AUTHENTIK_DOMAIN}/application/o/rmn-dashboard/end-session/?post_logout_redirect_uri=${logoutUrl}`;
    res.redirect(authentikLogout);
  } catch (error) {
    logger.error(error);
    res.status(500).json({ error: 'Logout failed' });
  }
}
