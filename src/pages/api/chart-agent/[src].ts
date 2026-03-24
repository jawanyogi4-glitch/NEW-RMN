import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { src } = req.query;

  if (!src || typeof src !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid src parameter' });
  }

  try {
    const response = await fetch(`https://app.shyftos.shyftcommerce.com/api/s3fetch/resource/chart-agent/${src}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // Add any required headers for the external API
        'User-Agent': 'RMN-Dashboard/1.0',
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({
        error: `Failed to fetch data: ${response.statusText}`,
      });
    }

    const data = await response.json();

    // Set appropriate headers
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'public, max-age=300'); // Cache for 5 minutes

    return res.status(200).json(data);
  } catch (error) {
    console.error('Chart agent API error:', error);
    return res.status(500).json({
      error: 'Internal server error while fetching chart data',
    });
  }
}
