import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { setCookie } from 'cookies-next';
import logger from '@/common/logger';
import { base64ToBytes, getAppBaseUrl } from '@/common/helpers';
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

// Amazon DSP's `state` is base64-encoded before the redirect to Amazon (see
// encodeAmazonDspState in seat-management-drawer.container.tsx), so it must be decoded
// back to the original JSON string before parseOAuthCallbackState can read it.
const decodeAmazonDspState = (rawState: string): string => {
  try {
    return new TextDecoder().decode(base64ToBytes(rawState));
  } catch (error) {
    logger.error(`Failed to base64-decode Amazon DSP OAuth state: ${rawState}`, error);
    return rawState;
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { code, state, seatId: seatIdQuery } = req.query;
  const baseRedirectURL = getAppBaseUrl() + '/integrations';
  const rawState = Array.isArray(state) ? state[0] : state;
  const decodedState = rawState ? decodeAmazonDspState(rawState) : rawState;
  const statePayload = parseOAuthCallbackState(decodedState);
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
            dspName: 'AMAZON_DSP',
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
      setCookie(ACCESS_TOKEN_COOKIE, bearerToken, { req, res, httpOnly: true });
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
