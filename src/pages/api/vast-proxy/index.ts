import type { NextApiRequest, NextApiResponse } from 'next';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';

const MAX_TARGET_URL_LENGTH = 8192;

/** Browser-like UA; omit Referer so ad servers are not given `localhost` as referer. */
const UPSTREAM_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

function isPrivateOrLocalHostname(hostname: string): boolean {
  const raw = hostname.trim().toLowerCase();
  const h = raw.startsWith('[') && raw.endsWith(']') ? raw.slice(1, -1) : raw;

  if (h === 'localhost' || h.endsWith('.localhost')) return true;
  if (h === '127.0.0.1' || h === '::1' || h === '0.0.0.0') return true;
  if (h === '169.254.169.254') return true;
  if (h.endsWith('.internal')) return true;

  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 127) return true;
  return false;
}

function parseTargetUrl(raw: string | undefined): URL | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_TARGET_URL_LENGTH) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (isPrivateOrLocalHostname(parsed.hostname)) return null;

  return parsed;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!req.cookies[ACCESS_TOKEN_COOKIE]) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const rawQ = req.query.url;
  const urlParam = Array.isArray(rawQ) ? rawQ[0] : rawQ;
  const target = parseTargetUrl(urlParam);
  if (!target) {
    return res.status(400).json({ error: 'Invalid or disallowed URL' });
  }

  try {
    const upstream = await fetch(target.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': UPSTREAM_USER_AGENT,
        Accept: 'application/xml, text/xml, application/xhtml+xml, */*;q=0.8',
      },
      redirect: 'follow',
    });

    const text = await upstream.text();

    if (!upstream.ok) {
      return res.status(502).json({ error: `Upstream returned ${upstream.status}` });
    }

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(200).send(text);
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch VAST', detail: String(err) });
  }
}
