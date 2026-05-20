import type { NextApiRequest, NextApiResponse } from 'next';

const getFileNameFromContentDisposition = (value?: string | null): string | undefined => {
  if (!value) return undefined;

  const utf8Match = value.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);

  const plainMatch = value.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1];
};

const getFileNameFromUrl = (url: string): string | undefined => {
  try {
    const parsed = new URL(url);
    const name = parsed.pathname.split('/').pop();
    return name || undefined;
  } catch {
    return undefined;
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { fileUrl, fileName } = req.body as { fileUrl?: string; fileName?: string };
  if (!fileUrl || typeof fileUrl !== 'string') {
    return res.status(400).json({ error: 'fileUrl is required' });
  }

  try {
    const parsedUrl = new URL(fileUrl);
    if (parsedUrl.protocol !== 'https:') {
      return res.status(400).json({ error: 'Only HTTPS file URLs are allowed' });
    }

    const upstream = await fetch(fileUrl);
    if (!upstream.ok) {
      return res.status(502).json({ error: 'Failed to fetch remote file' });
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const upstreamDisposition = upstream.headers.get('content-disposition');
    const name =
      (typeof fileName === 'string' && fileName.trim()) ||
      getFileNameFromContentDisposition(upstreamDisposition) ||
      getFileNameFromUrl(fileUrl) ||
      'download';
    const normalizedName = String(name).split('/').pop()?.split('\\').pop() || 'download';
    const safeName = normalizedName.replace(/[\r\n"]/g, '_');

    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('Content-Length', buffer.length.toString());
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    return res.status(200).send(buffer);
  } catch (error) {
    console.error('download-file error', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
