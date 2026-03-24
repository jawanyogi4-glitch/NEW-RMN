import https from 'https';
import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import environments from '@/common/environments';

const ALLOWED_HEADERS = [
  'content-type',
  'accept',
  'accept-language',
  'x-request-id',
  'x-correlation-id',
  'x-account-id',
];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!authToken) {
    return res.status(401).json({ error: 'UnAuthorized' });
  }

  const accountId = req.cookies[ACCOUNT_ID_COOKIE] as string;
  const { path = [], ...queryParams } = req.query;
  const headers: Record<string, string> = {
    'Content-Type': req.headers['content-type'] || 'application/json',
    Authorization: `Bearer ${authToken}`,
    'X-Account-Id': accountId,
  };

  // Add allowed headers from the original request
  Object.entries(req.headers).forEach(([key, value]) => {
    if (ALLOWED_HEADERS.includes(key.toLowerCase()) && value) {
      // If the header value is an array, take the first value
      headers[key] = Array.isArray(value) ? value[0] : value;
    }
  });

  const apiPath = (path as Array<string>).join('/');
  try {
    const config = {
      method: req.method,
      url: `${environments.API_BASE_URL}/${apiPath}`,
      headers,
      // Forward query parameters
      params: queryParams,
      // Forward request body if present
      data: req,
      transformRequest: (v: any) => v,
      decompress: false,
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
    };
    const response = await axios(config);
    return res.status(response.status).json(response.data);
  } catch (err: any) {
    // console.error(err);
    const errorStatus = err.response.status || err.status;
    const errorMessage = err.response?.data?.error || err?.message || 'Failed to proxy request';
    res.status(errorStatus).json({ message: errorMessage });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
