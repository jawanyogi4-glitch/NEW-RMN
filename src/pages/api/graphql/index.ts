import https from 'https';
import { appendFileSync } from 'fs';
import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { OptionsType, setCookie } from 'cookies-next/server';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import environments from '@/common/environments';

// Get the GraphQL endpoint from environment variable
const GRAPHQL_ENDPOINT = `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`;

if (!GRAPHQL_ENDPOINT) {
  throw new Error('NEXT_PUBLIC_GRAPHQL_ENDPOINT environment variable is not set');
}

// Headers that we want to forward to the GraphQL server
const ALLOWED_HEADERS = ['content-type', 'accept', 'accept-language', 'x-request-id', 'x-correlation-id'];

export const config = {
  api: {
    bodyParser: true,
  },
};

const cookieOptions: OptionsType = {
  httpOnly: true,
  secure: !environments.ALLOW_INSECURE,
  sameSite: !environments.ALLOW_INSECURE ? 'strict' : 'lax',
  path: '/',
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  // Ensure GRAPHQL_ENDPOINT is defined
  if (!GRAPHQL_ENDPOINT) {
    return res.status(500).json({
      errors: [{ message: 'GraphQL endpoint not configured' }],
    });
  }

  try {
    // Filter and transform headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add allowed headers from the original request
    Object.entries(req.headers).forEach(([key, value]) => {
      if (ALLOWED_HEADERS.includes(key.toLowerCase()) && value) {
        // If the header value is an array, take the first value
        headers[key] = Array.isArray(value) ? value[0] : value;
      }
    });

    // Get token from httpOnly cookie
    const token = req.cookies[ACCESS_TOKEN_COOKIE];
    const accountId = req.cookies[ACCOUNT_ID_COOKIE] as string;

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      headers['X-Account-Id'] = accountId;
    }

    // Forward the GraphQL request to the backend server using axios
    const response = await axios({
      method: 'POST',
      url: GRAPHQL_ENDPOINT,
      headers,
      data: req.body,
      validateStatus: () => true, // Accept any status code to handle it ourselves
      httpsAgent: new https.Agent({
        rejectUnauthorized: !environments.ALLOW_INSECURE, // Allow self-signed certs in development
        ...(environments.ALLOW_INSECURE
          ? {}
          : {
              checkServerIdentity: (hostname, cert) => {
                // Validate hostname matches certificate (only in production)
                if (hostname !== cert.subject.CN && !cert.subjectaltname?.includes(hostname)) {
                  throw new Error(`Hostname ${hostname} does not match certificate`);
                }
                return undefined; // No error
              },
            }),
      }),
    });

    const operationName = req.body?.operationName as string | undefined;
    const query = req.body?.query as string | undefined;
    const isOffsiteSetup =
      operationName === 'CreateOffsitePaymentSetup' || query?.includes('createOffsitePaymentSetup');
    if (isOffsiteSetup) {
      const setup = response.data?.data?.createOffsitePaymentSetup;
      // #region agent log
      try {
        appendFileSync(
          '/Users/vikramagarwal/Desktop/RMN-FNT-Ad-Platform-Dashboard/.cursor/debug-01b439.log',
          `${JSON.stringify({
            sessionId: '01b439',
            location: 'api/graphql/index.ts:CreateOffsitePaymentSetup',
            message: 'GraphQL proxy response for offsite payment setup',
            data: {
              status: response.status,
              hasSetup: !!setup,
              hasClientSecret: !!setup?.clientSecret,
              hasIntentId: !!setup?.intentId,
              errorMessage: response.data?.errors?.[0]?.message ?? null,
            },
            timestamp: Date.now(),
            runId: 'post-fix',
            hypothesisId: 'H2,H3,H4',
          })}\n`,
        );
      } catch {
        // ignore logging failures
      }
      // #endregion
    }

    // Check if this is a login mutation response
    const isLoginMutation = req.body?.operationName?.toLowerCase() === 'login';
    if (isLoginMutation && response.data?.data?.login?.token) {
      // Set httpOnly cookie with the token using cookies-next/server
      setCookie(ACCESS_TOKEN_COOKIE, response.data.data.login.token, {
        req,
        res,
        ...cookieOptions,
        maxAge: 24 * 60 * 60,
      } as OptionsType);
    }

    // Check if this is a logout mutation
    const isLogoutMutation = req.body?.operationName?.toLowerCase() === 'logout';
    if (isLogoutMutation) {
      // Clear the auth cookie
      setCookie(ACCESS_TOKEN_COOKIE, '', {
        req,
        res,
        ...cookieOptions,
        maxAge: 0,
      } as OptionsType);
    }

    // Forward the response status and data back to the client
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('GraphQL proxy error:', error);
    res.status(500).json({
      errors: [
        {
          message: 'Internal server error',
        },
      ],
    });
  }
}