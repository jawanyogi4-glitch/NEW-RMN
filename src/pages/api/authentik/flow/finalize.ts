/**
 * GET /api/authentik/flow/finalize
 *
 * Called by the client after the flow executor returns an `xak-flow-redirect`
 * terminal stage. Uses the authentik session we accumulated (now logged in)
 * to silently obtain an OAuth authorization code (prompt=none), exchanges it
 * for an access token, and sets the rmn_token cookie just like the existing
 * /api/authentik/callback handler does for the redirect flow.
 *
 * Response: { ok: true, nextUrl: string }
 */
import type { NextApiRequest, NextApiResponse } from 'next';
import { deleteCookie, getCookie, setCookie } from 'cookies-next';
import axios from 'axios';
import environments from '@/common/environments';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE, ID_TOKEN_COOKIE } from '@/common/constants';
import { getAppBaseUrl } from '@/common/helpers';
import { FLOW_COOKIE_NAME, openFlowState } from '@/modules/auth/helpers/authentik-flow-cookie';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!environments.AUTHENTIK_EMBEDDED_LOGIN) {
    return res.status(404).json({ error: 'Embedded login disabled' });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // cookies-next@5 getCookie is async on the server (returns a Promise) — must await.
  const sealed = String((await getCookie(FLOW_COOKIE_NAME, { req, res })) ?? '');
  const state = openFlowState(sealed);
  if (!state) {
    return res.status(440).json({ error: 'Sign-in flow expired. Please restart.' });
  }

  const redirectUri = `${getAppBaseUrl()}/api/authentik/callback`;
  const authorizeUrl =
    `${environments.AUTHENTIK_DOMAIN}/application/o/authorize/` +
    `?client_id=${encodeURIComponent(environments.AUTHENTIK_CLIENT_ID || '')}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent('openid profile email')}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&prompt=none`;

  try {
    // Silent authorize using the session cookies we collected during the flow.
    // Authentik responds 302 to the redirect_uri with ?code=… in the query.
    const authResp = await axios.get(authorizeUrl, {
      headers: { Cookie: state.authentikSessionCookie },
      maxRedirects: 0,
      validateStatus: () => true,
    });

    if (authResp.status !== 302) {
      logger.error(`Authentik authorize expected 302, got ${authResp.status}`);
      return res.status(502).json({ error: 'Could not complete sign-in' });
    }

    const location = String(authResp.headers.location || '');
    let code: string | null = null;
    try {
      // Location is an absolute URL pointing at our callback
      code = new URL(location).searchParams.get('code');
    } catch {
      code = null;
    }

    if (!code) {
      logger.error(`No authorization code in authorize response: ${location}`);
      return res.status(502).json({ error: 'No authorization code returned' });
    }

    // Exchange code for access token — mirrors the existing callback handler.
    const tokenForm = new URLSearchParams();
    tokenForm.append('grant_type', 'authorization_code');
    tokenForm.append('code', code);
    tokenForm.append('redirect_uri', redirectUri);
    tokenForm.append('client_id', environments.AUTHENTIK_CLIENT_ID || '');
    tokenForm.append('client_secret', environments.AUTHENTIK_CLIENT_SECRET || '');

    const tokenResp = await axios.post(
      `${environments.AUTHENTIK_DOMAIN}/application/o/token/`,
      tokenForm.toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
    );

    const accessToken: string | undefined = tokenResp.data?.access_token;
    const idToken: string | undefined = tokenResp.data?.id_token;
    if (!accessToken) {
      logger.error('Token exchange returned no access_token');
      return res.status(502).json({ error: 'No access token returned' });
    }

    await setCookie(ACCESS_TOKEN_COOKIE, accessToken, {
      req,
      res,
      httpOnly: true,
      secure: !environments.ALLOW_INSECURE,
      sameSite: 'lax',
      path: '/',
    });

    // Store id_token so logout can perform a silent RP-initiated logout
    // (id_token_hint) and skip authentik's hosted logout page.
    if (idToken) {
      await setCookie(ID_TOKEN_COOKIE, idToken, {
        req,
        res,
        httpOnly: true,
        secure: !environments.ALLOW_INSECURE,
        sameSite: 'lax',
        path: '/',
      });
    }

    // Flow is done — clear the ephemeral flow cookie.
    await deleteCookie(FLOW_COOKIE_NAME, { req, res, path: '/' });

    // Fall back to the app base (<url>/app) when there's no deep-link, matching
    // the OAuth callback redirect — '/' would land outside the basePath.
    return res.status(200).json({ ok: true, nextUrl: state.nextUrl || getAppBaseUrl() });
  } catch (error) {
    logger.error(error);
    return res.status(500).json({ error: 'Could not finalize sign-in' });
  }
}
