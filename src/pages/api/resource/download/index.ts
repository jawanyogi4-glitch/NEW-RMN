import { NextApiRequest, NextApiResponse } from 'next';
import { setCookie } from 'cookies-next';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE, REDIRECT_URI_COOKIE } from '@/common/constants';
import environments from '@/common/environments';
import ROUTES from '@/common/routes';
import { cookiesOptions } from '@/common/helpers';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const accessToken = req.cookies[ACCESS_TOKEN_COOKIE];

  const extractAccountId = (input?: string) => {
    const regex = /^([A-Za-z0-9+\/=]+)(\/|$)/;
    const match = input?.match(regex);

    if (match) {
      const base64String = match[1];

      try {
        const decodedAccountId = Buffer.from(base64String, 'base64').toString('utf-8');
        return decodedAccountId;
      } catch {
        return null;
      }
    }

    return null;
  };

  const accountId = extractAccountId(req.query?.accountId as string);

  if (accountId) {
    setCookie(ACCOUNT_ID_COOKIE, accountId, { req, res, ...cookiesOptions });
  }

  if (accessToken) {
    res
      .status(200)
      .redirect(
        `${environments.BASE_PATH ?? ''}${ROUTES.ENCRYPTED_DOWNLOAD}?${new URLSearchParams(
          req.query as any,
        ).toString()}`,
      );
  } else {
    setCookie(REDIRECT_URI_COOKIE, JSON.stringify(req.query), { req, res, ...(cookiesOptions as any) });
    res.status(200).redirect(`${environments.BASE_PATH ?? ''}${ROUTES.AUTH.LOGIN}`);
  }
}
