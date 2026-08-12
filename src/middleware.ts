import { getSession } from '@auth0/nextjs-auth0/edge';
import { NextRequest, NextResponse } from 'next/server';
import { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies';
import { ACCESS_TOKEN_COOKIE, AUTH_PROVIDER, REDIRECT_URI_COOKIE, USER_ACL } from './common/constants';
import environments from './common/environments';
import ROUTES from './common/routes';
import { sessionCookieOptions, validateAndSanitizeUrl } from './common/helpers';
import { addSecurityHeaders } from './middleware/security-headers';
import { showMessage } from './redux/actions';

const redirectToLogin = (req: NextRequest) => {
  const baseUrl = environments.BASE_PATH ? `${environments.BASE_PATH}/login` : '/login';
  const redirectUrl = new URL(baseUrl, req.url);
  return NextResponse.redirect(redirectUrl);
};

const redirectTo401 = (req: NextRequest) => {
  const baseUrl = environments.BASE_PATH ? `${environments.BASE_PATH}/401` : '/401';
  const redirectUrl = new URL(baseUrl, req.url);
  return NextResponse.redirect(redirectUrl);
};

const redirectTo403 = (req: NextRequest) => {
  const baseUrl = environments.BASE_PATH ? `${environments.BASE_PATH}/403` : '/403';
  const redirectUrl = new URL(baseUrl, req.url);
  return NextResponse.redirect(redirectUrl);
};

const FULL_ACCESS_REQUIRED_ROUTES = [
  ROUTES.CAMPAIGN.ADD,
  ROUTES.CAMPAIGN.EDIT,
  ROUTES.AD_ITEM.ADD,
  ROUTES.AD_ITEM.EDIT,
  ROUTES.CREATIVE.ADD_CREATIVE,
  ROUTES.CREATIVE.EDIT_CREATIVE,
  ROUTES.CREATIVE.ADD_TEMPLATE,
  ROUTES.CREATIVE.EDIT_TEMPLATE,
  ROUTES.INVENTORY.ADD_AD_UNIT,
  ROUTES.INVENTORY.ADD_PLACEMENT,
  ROUTES.INVENTORY.EDIT_AD_UNIT,
  ROUTES.INVENTORY.EDIT_PLACEMENT,
  ROUTES.ADVERTISERS.ADD_ADVERTISER,
  ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER,
  ROUTES.ADVERTISERS.EDIT_ADVERTISER,
  ROUTES.AUDIENCE.AUDIENCE_ADD,
  ROUTES.AUDIENCE.EDIT,
  ROUTES.AUDIENCE.KEY_VALUES_ADD,
  ROUTES.AUDIENCE.KEY_VALUES_EDIT,
  ROUTES.REPORT.ADD,
  ROUTES.REPORT.EDIT,
  ROUTES.USERS.ADD,
  ROUTES.USERS.EDIT,
  ROUTES.WALLET.ADD_WALLET,
  ROUTES.WALLET.ADD_TEAM,
  ROUTES.YIELD.CREATE,
  ROUTES.YIELD.EDIT,
  ROUTES.YIELD.SSP_CONFIGURE,
  // Social Campaign routes
  ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE,
  ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT,
  ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
  ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT,
  ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE,
  ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT,
];

const isCreateOrEditRoute = (pathname: string): boolean => {
  const createEditPatterns = [/\/add-/, /\/edit-/, /\/create/, /\/add\//, /\/edit\//, /\/add$/, /\/edit$/];
  return createEditPatterns.some(pattern => pattern.test(pathname));
};

const requiresFullAccess = (pathname: string): boolean => {
  if (FULL_ACCESS_REQUIRED_ROUTES.some(route => pathname.startsWith(route))) {
    return true;
  }
  return isCreateOrEditRoute(pathname);
};

const redirectToDownloadCenter = (req: NextRequest, emailQueries: string, accessToken: string = '') => {
  try {
    const currentPath = req.nextUrl.pathname;
    if (currentPath.includes('encrypted-download')) {
      const response = NextResponse.next();
      response.cookies.delete(REDIRECT_URI_COOKIE);
      return response;
    }

    const purifiedString = new URLSearchParams(JSON.parse(emailQueries)).toString();
    const nextPathname = `${ROUTES.ENCRYPTED_DOWNLOAD}?${purifiedString}`;
    const nextPath = `${environments.BASE_PATH ?? ''}${nextPathname}`;

    const fullUrl = new URL(nextPath, req.url);

    const validatedUrl = validateAndSanitizeUrl(fullUrl.toString(), true);

    const nextResponse = NextResponse.redirect(new URL(validatedUrl));
    nextResponse.cookies.delete(REDIRECT_URI_COOKIE);
    if (accessToken) {
      nextResponse.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, sessionCookieOptions as Partial<ResponseCookie>);
    }
    return nextResponse;
  } catch (error) {
    console.error('Invalid redirect URL:', error);
    showMessage('Invalid redirect URL');
    return redirectToLogin(req);
  }
};

export default async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const requestUrl = environments.BASE_PATH ? new URL(req.url.replace(environments.BASE_PATH, '')) : new URL(req.url);

  // Add security headers to all responses
  addSecurityHeaders(req, res);

  if (
    [ROUTES.UNAUTHORIZED, ROUTES.FORBIDDEN, '/404'].includes(requestUrl.pathname) &&
    !req.cookies.get(ACCESS_TOKEN_COOKIE)?.value
  ) {
    return redirectToLogin(req);
  }

  let accessTokenValue;

  switch (process.env.NEXT_PUBLIC_AUTH_PROVIDER) {
    case AUTH_PROVIDER.auth0:
      const user = await getSession(req as any, res as any);
      if (!user) {
        return redirectToLogin(req);
      }
      accessTokenValue = user.accessToken;
      res.cookies.set(ACCESS_TOKEN_COOKIE, user.accessToken || '', sessionCookieOptions as Partial<ResponseCookie>);
      break;
    case AUTH_PROVIDER.authentik:
    case AUTH_PROVIDER.rmn:
      const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE);
      if (!accessToken?.value) {
        return redirectToLogin(req);
      }
      accessTokenValue = accessToken.value;
      res.cookies.set(ACCESS_TOKEN_COOKIE, accessToken.value, sessionCookieOptions as Partial<ResponseCookie>);
      break;
  }

  const aclCookies = req.cookies.get(USER_ACL);
  const userAcl = aclCookies ? JSON.parse(aclCookies.value) : [];
  //need to fix VIEW_TEMPLATE route
  const path = requestUrl.search.includes('tab') ? `${requestUrl.pathname}${requestUrl.search}` : requestUrl.pathname;

  if (requiresFullAccess(requestUrl.pathname)) {
    if (Array.isArray(userAcl) && userAcl.length > 0) {
      const hasNoAccess = userAcl.some(blockedRoute => {
        return requestUrl.pathname.startsWith(blockedRoute);
      });

      if (hasNoAccess) {
        return redirectTo403(req);
      }
    }
  }

  if (Array.isArray(userAcl) && userAcl.some(route => path.startsWith(route))) {
    return redirectTo401(req);
  }

  const redirectCookie = req.cookies.get(REDIRECT_URI_COOKIE);
  if (redirectCookie?.value) {
    return await redirectToDownloadCenter(req, redirectCookie.value, accessTokenValue);
  }

  return res;
}

export const config = {
  matcher: [
    '/',
    '/account',
    '/advertisers/:path*',
    '/audience/:path*',
    '/campaigns/:path*',
    '/creatives/:path*',
    '/change-requests/:path*',
    '/dashboard',
    '/inventory/:path*',
    '/integrations/:path*',
    '/social-campaigns/:path*',
    '/notifications',
    '/profile',
    '/reporting/:path*',
    '/users/:path*',
    '/wallet/:path*',
    '/wallet/:id',
    '/insights/:path*',
    '/data-ops/:path*',
    '/yield/:path*',
    '/encrypted-download',
    '/401',
    '/403',
    '/404',
  ],
};
