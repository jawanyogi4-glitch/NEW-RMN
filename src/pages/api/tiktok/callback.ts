import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { setCookie } from 'cookies-next';
import { ChannelCode } from 'types';
import logger from '@/common/logger';
import { getAppBaseUrl } from '@/common/helpers';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';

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
  const { code, auth_code, state, seatId } = req.query;

  const baseRedirectURL = getAppBaseUrl() + '/integrations';

  // TikTok may send either 'code' or 'auth_code' (or both)
  const tokenParam = auth_code as string;

  if (!tokenParam || !state) {
    logger.error(`TikTok OAuth: missing parameters. code=${code}, auth_code=${auth_code}, state=${state}`);
    res.redirect(`${baseRedirectURL}`);
    return;
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const token = req.cookies[ACCESS_TOKEN_COOKIE] || (state as string);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    headers['X-OAuth-Callback'] = 'true';
    headers['X-Service-Type'] = 'oauth-callback';

    const response = await axios({
      method: 'POST',
      url: GRAPHQL_ENDPOINT,
      headers,
      data: {
        query: OAUTH2_CALLBACK_MUTATION,
        variables: {
          oAuthData: {
            dspName: ChannelCode.Tiktok,
            state: state as string,
            token: tokenParam,
            ...(seatId && { seatId: seatId as string }),
          },
        },
      },
      validateStatus: () => true,
      maxRedirects: 5,
    });

    if (token) {
      setCookie(ACCESS_TOKEN_COOKIE, token, { req, res, httpOnly: true });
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
