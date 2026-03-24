import { handleAuth, handleLogin, handleLogout } from '@auth0/nextjs-auth0';
import { deleteCookie } from 'cookies-next';
import { NextApiRequest, NextApiResponse } from 'next';
import environments from '@/common/environments';
import logger from '@/common/logger';
import { COOKIES_KEYS } from '@/common/constants';

interface LoginRequest extends NextApiRequest {}
interface LoginResponse extends NextApiResponse {}

interface LogoutRequest extends NextApiRequest {}
interface LogoutResponse extends NextApiResponse {}

export default handleAuth({
  login: async (req: LoginRequest, res: LoginResponse) => {
    try {
      await handleLogin(req, res, {
        authorizationParams: {
          audience: environments.AUTH0_AUDIENCE,
        },
      });
    } catch (_err) {
      res.status(400).end('Error');
    }
  },
  logout: async (req: LogoutRequest, res: LogoutResponse) => {
    try {
      COOKIES_KEYS.forEach(item => {
        deleteCookie(item, { req, res });
      });
      let logoutUrl = `${environments.APP_BASE_URL}/login`;

      if (environments.BASE_PATH) {
        logoutUrl = `${environments.APP_BASE_URL}${environments.BASE_PATH}/login`;
      }

      await handleLogout(req, res, {
        returnTo: logoutUrl,
      });
    } catch (error) {
      logger.error(error);
      res.status(500).end('Internal Server Error');
    }
  },
});
