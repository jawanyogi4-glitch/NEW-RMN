/**
 * POST /api/authentik/flow/submit
 *
 * Submits a stage response to authentik's flow executor using the session
 * cookies stored in the encrypted ak_flow cookie, then returns the next stage
 * JSON (or an xak-flow-redirect component if the flow is complete).
 *
 * Authentik's executor uses a Post/Redirect/Get pattern between stages:
 *   POST <executor>  -> 302 Location: <executor>   (advances the flow plan)
 *   GET  <executor>  -> 200 { component: 'ak-stage-…' }   (next challenge)
 * So after POSTing we follow the redirect(s) with GETs until we get a JSON
 * challenge back, accumulating any rotated session cookies along the way.
 *
 * Body: arbitrary stage payload required by the current stage,
 *       e.g. { component: 'ak-stage-identification', uid_field: 'user@…' }
 */
import type { NextApiRequest, NextApiResponse } from 'next';
import { getCookie, setCookie } from 'cookies-next';
import axios, { AxiosResponse } from 'axios';
import environments from '@/common/environments';
import logger from '@/common/logger';
import { sessionCookieOptions } from '@/common/helpers';
import {
  FLOW_COOKIE_NAME,
  mergeCookieJar,
  openFlowState,
  sealFlowState,
} from '@/modules/auth/helpers/authentik-flow-cookie';

const DEFAULT_FLOW_SLUG = 'default-authentication-flow';
const FLOW_TTL_SECONDS = 5 * 60;
const MAX_REDIRECT_HOPS = 5;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!environments.AUTHENTIK_EMBEDDED_LOGIN) {
    return res.status(404).json({ error: 'Embedded login disabled' });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // cookies-next@5 getCookie is async on the server (returns a Promise) — must await.
  const sealed = String((await getCookie(FLOW_COOKIE_NAME, { req, res })) ?? '');
  const state = openFlowState(sealed);
  if (!state) {
    // 440 ≈ "login timeout" — surface to the UI as "restart sign-in"
    return res.status(440).json({ error: 'Sign-in flow expired. Please restart.' });
  }

  // Use the slug this session was started with (authentication vs recovery).
  const flowSlug = state.flowSlug || DEFAULT_FLOW_SLUG;
  const executorUrl = `${environments.AUTHENTIK_DOMAIN}/api/v3/flows/executor/${flowSlug}/?query=`;
  let cookieJar = state.authentikSessionCookie;

  const mergeFrom = (resp: AxiosResponse) => {
    const setCookies = (resp.headers['set-cookie'] || []) as string[];
    if (setCookies.length) cookieJar = mergeCookieJar(cookieJar, setCookies);
  };

  try {
    // 1. POST the current stage response.
    let resp = await axios.post(executorUrl, req.body ?? {}, {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Cookie: cookieJar,
      },
      validateStatus: () => true,
      maxRedirects: 0,
    });
    mergeFrom(resp);

    // 2. Follow the Post/Redirect/Get chain back to the executor until we land
    //    on a JSON challenge (2xx). Each hop may rotate the session cookie.
    let hops = 0;
    while (resp.status >= 300 && resp.status < 400 && hops < MAX_REDIRECT_HOPS) {
      const location = String(resp.headers.location || '');
      if (!location) break;
      const nextUrl = new URL(location, environments.AUTHENTIK_DOMAIN).toString();
      resp = await axios.get(nextUrl, {
        headers: { Accept: 'application/json', Cookie: cookieJar },
        validateStatus: () => true,
        maxRedirects: 0,
      });
      mergeFrom(resp);
      hops += 1;
    }

    if (resp.status >= 500) {
      logger.error(`Authentik flow submit returned ${resp.status}`);
      return res.status(502).json({ error: 'Authentik upstream error' });
    }
    if (resp.status >= 300 && resp.status < 400) {
      // Still redirecting after the hop budget — give up and let the UI restart.
      logger.error(`Authentik flow submit exceeded redirect budget (last status ${resp.status})`);
      return res.status(502).json({ error: 'Sign-in flow could not advance' });
    }

    // 3. Persist the (possibly rotated) session jar back into the encrypted cookie.
    const newSealed = sealFlowState({
      authentikSessionCookie: cookieJar,
      csrfToken: state.csrfToken,
      nextUrl: state.nextUrl,
      flowSlug: state.flowSlug,
    });
    await setCookie(FLOW_COOKIE_NAME, newSealed, {
      req,
      res,
      ...sessionCookieOptions,
      sameSite: 'lax',
      maxAge: FLOW_TTL_SECONDS,
    });

    return res.status(200).json(resp.data);
  } catch (error) {
    logger.error(error);
    return res.status(500).json({ error: 'Sign-in step failed' });
  }
}
