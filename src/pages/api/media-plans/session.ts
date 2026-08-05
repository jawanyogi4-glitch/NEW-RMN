import type { NextApiRequest, NextApiResponse } from 'next';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';

export type MediaPlansSessionResponse = {
  token: string;
};

/**
 * Returns the current RMN access token for the Media Plans iframe handshake.
 * The cookie is httpOnly, so the parent page cannot read it from document.cookie —
 * this route bridges that for a same-origin postMessage handoff.
 */
export default function handler(req: NextApiRequest, res: NextApiResponse<MediaPlansSessionResponse | { error: string }>) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!token) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  // Avoid caching auth material in browsers or intermediate proxies.
  res.setHeader('Cache-Control', 'no-store');

  return res.status(200).json({ token });
}
