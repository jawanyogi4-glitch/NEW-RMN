import { NextApiRequest, NextApiResponse } from 'next';
import { deleteCookie, getCookie, setCookie } from 'cookies-next';
import axios from 'axios';
import environments from '@/common/environments';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ID_TOKEN_COOKIE, COOKIES_KEYS } from '@/common/constants';
import { getAppBaseUrl, sessionCookieOptions } from '@/common/helpers';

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
    const id_token = response.data.id_token;

    setCookie(ACCESS_TOKEN_COOKIE, access_token, { req, res, ...sessionCookieOptions });
    // Persist the id_token so logout can perform RP-initiated (silent) logout
    // via id_token_hint, avoiding authentik's hosted logout-confirmation page.
    if (id_token) {
      setCookie(ID_TOKEN_COOKIE, id_token, { req, res, ...sessionCookieOptions });
    }

    res.redirect(getAppBaseUrl());
  } catch (error) {
    logger.error(error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

async function logout(req: AuthRequest, res: AuthResponse) {
  try {
    // Read the id_token before clearing cookies — it's needed as id_token_hint
    // so authentik performs a silent RP-initiated logout and redirects straight
    // back to /login, instead of rendering its hosted logout-confirmation page.
    // cookies-next@5 getCookie is async on the server — must await.
    const idToken = String((await getCookie(ID_TOKEN_COOKIE, { req, res })) ?? '');

    COOKIES_KEYS.forEach(item => deleteCookie(item, { req, res }));

    const logoutUrl = `${getAppBaseUrl()}/login`;

    // Local logout: the embedded flow is proxied server-side, so the browser's
    // authentik SSO cookie never participates in dashboard login — clearing our
    // own cookies and going to /login is enough for a clean re-login, and it
    // avoids authentik's hosted "Logout successful" page entirely.
    if (environments.AUTHENTIK_SKIP_END_SESSION) {
      return res.redirect(logoutUrl);
    }

    // Global SSO logout: route through authentik's end-session with id_token_hint
    // so the authentik session is invalidated too. Requires the provider's
    // invalidation flow to redirect back to post_logout_redirect_uri (see docs).
    let authentikLogout =
      `${environments.AUTHENTIK_DOMAIN}/application/o/rmn-dashboard/end-session/` +
      `?post_logout_redirect_uri=${encodeURIComponent(logoutUrl)}`;
    if (idToken) {
      authentikLogout += `&id_token_hint=${encodeURIComponent(idToken)}`;
    }

    res.redirect(authentikLogout);
  } catch (error) {
    logger.error(error);
    res.status(500).json({ error: 'Logout failed' });
  }
}
