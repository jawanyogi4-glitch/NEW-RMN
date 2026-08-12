import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { setCookie } from 'cookies-next';
import { ChannelCode } from 'types';
import logger from '@/common/logger';
import { getAppBaseUrl, sessionCookieOptions } from '@/common/helpers';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';
import { parseOAuthCallbackState } from '@/pages/api/lib/parse-oauth-callback-state';

const OAUTH2_CALLBACK_MUTATION = `
  mutation oAuth2Callback($oAuthData: OAuthCallbackInput!) {
    oAuth2Callback(oAuthData: $oAuthData) {
      provider
      success
    }
  }
`;

const GRAPHQL_ENDPOINT = `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { code, auth_code, state, seatId: seatIdQuery } = req.query;

  const baseRedirectURL = getAppBaseUrl() + '/integrations';

  // TikTok may send either 'code' or 'auth_code' (or both)
  const tokenParam = auth_code as string;

  const statePayload = parseOAuthCallbackState(state);
  if (!tokenParam || !statePayload.oauthState) {
    logger.error(`TikTok OAuth: missing parameters. code=${code}, auth_code=${auth_code}, state=${state}`);
    res.redirect(`${baseRedirectURL}`);
    return;
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const bearerToken =
      req.cookies[ACCESS_TOKEN_COOKIE] || statePayload.embeddedSessionToken;
    if (bearerToken) {
      headers['Authorization'] = `Bearer ${bearerToken}`;
    }

    headers['X-OAuth-Callback'] = 'true';
    headers['X-Service-Type'] = 'oauth-callback';

    const resolvedSeatId = statePayload.embeddedSeatId ?? (seatIdQuery as string | undefined);

    const response = await axios({
      method: 'POST',
      url: GRAPHQL_ENDPOINT,
      headers,
      data: {
        query: OAUTH2_CALLBACK_MUTATION,
        variables: {
          oAuthData: {
            dspName: ChannelCode.Tiktok,
            state: statePayload.oauthState,
            token: tokenParam,
            ...(resolvedSeatId && { seatId: resolvedSeatId }),
          },
        },
      },
      validateStatus: () => true,
      maxRedirects: 5,
    });

    if (bearerToken) {
      setCookie(ACCESS_TOKEN_COOKIE, bearerToken, { req, res, ...sessionCookieOptions });
    }

    if (!response.data?.data?.oAuth2Callback?.success) {
      res.redirect(`${baseRedirectURL}`);
      return;
    }

    res.redirect(`${baseRedirectURL}`);
    return;
  } catch (error) {
    res.redirect(`${baseRedirectURL}`);
    logger.error(`TikTok OAuth callback processing failed`, error);
    return;
  }
}
