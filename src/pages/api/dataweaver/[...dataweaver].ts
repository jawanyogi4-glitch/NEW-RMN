import https from 'https';
import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE } from '@/common/constants';
import environments from '../../../common/environments';

// Define the DataWeaver API endpoint
const DATA_WEAVER_API_URL = environments.DATA_WEAVER_BASE_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Get token from httpOnly cookie
    const authToken = req.cookies[ACCESS_TOKEN_COOKIE];
    if (!authToken) {
      return res.status(401).json({ error: 'UnAuthorized' });
    }
    // Get the path from the request URL, removing the /api/dataweaver prefix
    const path = req.url?.replace('/api/dataweaver', '') || '';
    const accountId = req.cookies[ACCOUNT_ID_COOKIE];

    // Prepare the request configuration
    const config = {
      method: req.method,
      url: `${DATA_WEAVER_API_URL}${path}`,
      headers: {
        'x-api-key': environments.DATA_WEAVER_API_KEY,
        'Content-Type': req.headers['content-type'] || 'application/json',
        Authorization: `Bearer ${authToken}`,
        'X-Account-Id': accountId,
      },
      // Forward query parameters
      params: req.query,
      // Forward request body if present
      data: req.body,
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

    // Make the request to the DataWeaver server
    const response = await axios(config);

    // Return the response from the DataWeaver server
    return res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Error proxying request to DataWeaver:', error);

    // Handle axios errors
    if (axios.isAxiosError(error)) {
      // If the DataWeaver server returned an error response
      if (error.response) {
        return res.status(error.response.status).json(error.response.data);
      }
    }

    return res.status(500).json({ error: 'Internal Server Error' });
  }
}

// Enable body parsing for the request
export const config = {
  api: {
    bodyParser: true,
  },
};
