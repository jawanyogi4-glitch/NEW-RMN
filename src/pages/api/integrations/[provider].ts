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

const PROVIDER_TO_DSP: Record<string, ChannelCode> = {
  youtube: ChannelCode.Youtube,
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { code, state, seatId: seatIdQuery, provider } = req.query;
  const baseRedirectURL = getAppBaseUrl() + '/integrations';
  const dspName = PROVIDER_TO_DSP[String(provider).toLowerCase()];
  const statePayload = parseOAuthCallbackState(state);
  if (!code || !statePayload.oauthState) {
    logger.error(`Missing OAuth parameters: code=${code}, state=${state}`);
    res.redirect(`${baseRedirectURL}`);
    return;
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const bearerToken = req.cookies[ACCESS_TOKEN_COOKIE] || statePayload.embeddedSessionToken;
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
            dspName,
            state: statePayload.oauthState,
            token: code as string,
            ...(resolvedSeatId && { seatId: resolvedSeatId }),
          },
        },
      },
      validateStatus: () => true,
      maxRedirects: 5,
    });

    // Set the access token cookie before redirecting to maintain authentication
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
    logger.error(`OAuth callback processing failed`, error);
    return;
  }
}
