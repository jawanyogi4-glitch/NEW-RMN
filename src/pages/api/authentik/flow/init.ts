/**
 * POST /api/authentik/flow/init
 *
 * Starts an embedded authentik authentication flow. Hits authentik's flow
 * executor with no cookies, captures the session cookies it sets, seals them
 * into the encrypted ak_flow cookie, and returns the first stage JSON for the
 * client to render.
 *
 * Body: { nextUrl?: string, flow?: 'authentication' | 'recovery' }
 *   - flow defaults to 'authentication'. 'recovery' starts the forgot-password
 *     flow (requires AUTHENTIK_RECOVERY_FLOW_SLUG to be configured).
 * Response: stage JSON from authentik (component, response_errors, …)
 */
import type { NextApiRequest, NextApiResponse } from 'next';
import { setCookie } from 'cookies-next';
import axios from 'axios';
import environments from '@/common/environments';
import logger from '@/common/logger';
import { sessionCookieOptions } from '@/common/helpers';
import {
  FLOW_COOKIE_NAME,
  sealFlowState,
  serializeSetCookies,
} from '@/modules/auth/helpers/authentik-flow-cookie';

const AUTH_FLOW_SLUG = 'default-authentication-flow';
const FLOW_TTL_SECONDS = 5 * 60;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!environments.AUTHENTIK_EMBEDDED_LOGIN) {
    return res.status(404).json({ error: 'Embedded login disabled' });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const nextUrl = sanitizeNextUrl(req.body?.nextUrl);

  // Pick the flow slug: authentication (default) or recovery (forgot-password).
  let flowSlug = AUTH_FLOW_SLUG;
  if (req.body?.flow === 'recovery') {
    if (!environments.AUTHENTIK_RECOVERY_FLOW_SLUG) {
      return res.status(404).json({ error: 'Recovery flow not configured' });
    }
    flowSlug = environments.AUTHENTIK_RECOVERY_FLOW_SLUG;
  }

  const url = `${environments.AUTHENTIK_DOMAIN}/api/v3/flows/executor/${flowSlug}/?query=`;

  try {
    const upstream = await axios.get(url, {
      headers: { Accept: 'application/json' },
      validateStatus: () => true,
    });

    if (upstream.status >= 400) {
      logger.error(`Authentik flow init (${flowSlug}) returned ${upstream.status}`);
      return res.status(502).json({ error: 'Could not start sign-in flow' });
    }

    const setCookies = (upstream.headers['set-cookie'] || []) as string[];
    const authentikSessionCookie = serializeSetCookies(setCookies);
    const sealed = sealFlowState({ authentikSessionCookie, nextUrl, flowSlug });

    await setCookie(FLOW_COOKIE_NAME, sealed, {
      req,
      res,
      ...sessionCookieOptions,
      sameSite: 'lax',
      maxAge: FLOW_TTL_SECONDS,
    });

    return res.status(200).json(upstream.data);
  } catch (error) {
    logger.error(error);
    return res.status(500).json({ error: 'Sign-in flow could not be started' });
  }
}

/**
 * Only allow same-origin, root-relative paths as the nextUrl — prevents
 * open-redirect on the final hop.
 */
function sanitizeNextUrl(input: unknown): string | undefined {
  if (typeof input !== 'string' || !input) return undefined;
  if (!input.startsWith('/') || input.startsWith('//')) return undefined;
  return input;
}
