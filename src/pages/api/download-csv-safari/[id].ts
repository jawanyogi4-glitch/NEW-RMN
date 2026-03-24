import https from 'https';
import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import environments from '@/common/environments';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';

// Server-side GraphQL client for API routes
const makeGraphQLRequest = async (query: string, variables: any, token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await axios({
      method: 'POST',
      url: `${environments.API_BASE_URL}/graphql`,
      headers,
      data: {
        query,
        variables,
      },
      timeout: 30000, // 30 second timeout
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

    return response.data;
  } catch (error) {
    console.error('GraphQL request failed:', error);
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED') {
        throw new Error('Request timeout - GraphQL service is not responding');
      }
      if (error.response) {
        throw new Error(`GraphQL service error: ${error.response.status} ${error.response.statusText}`);
      }
      if (error.request) {
        throw new Error('GraphQL service is unreachable');
      }
    }
    throw new Error('GraphQL request failed: ' + (error as Error).message);
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { id } = req.query;
    const reportId = id as string;

    console.debug('Safari CSV download request for report ID:', reportId);

    // Get token from cookie
    const token = req.cookies[ACCESS_TOKEN_COOKIE];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // GraphQL query to get CSV file URL
    const query = `
      query GenerateCsvFileUrl($id: ID!) {
        generateCsvFileUrl(id: $id)
      }
    `;

    console.debug('Making GraphQL request for report:', reportId);

    // Make GraphQL request with timeout
    const response = await makeGraphQLRequest(query, { id: reportId }, token);

    console.debug('GraphQL response:', response);

    // Check for GraphQL errors
    if (response.errors) {
      console.error('GraphQL errors:', response.errors);
      return res.status(500).json({
        error: 'Backend service error: ' + response.errors[0]?.message || 'Unknown error',
      });
    }

    if (!response.data?.generateCsvFileUrl) {
      console.error('No CSV file URL returned for report:', reportId);
      return res.status(404).json({ error: 'Report not found or not ready' });
    }

    console.debug('CSV file URL:', response.data.generateCsvFileUrl);

    // Fetch the CSV content from the external URL with streaming support
    const csvResponse = await fetch(response.data.generateCsvFileUrl, {
      headers: {
        Accept: 'text/csv, application/csv, */*',
        'Cache-Control': 'no-cache',
      },
    });
    console.debug('CSV fetch response status:', csvResponse.status);
    console.debug('CSV fetch response headers:', Object.fromEntries(csvResponse.headers.entries()));

    if (!csvResponse.ok) {
      console.error('Failed to fetch CSV file:', {
        status: csvResponse.status,
        statusText: csvResponse.statusText,
        url: response.data.generateCsvFileUrl,
      });
      return res.status(500).json({ error: 'Failed to fetch CSV file' });
    }

    // Get content length for proper headers
    const contentLength = csvResponse.headers.get('content-length');
    const csvContent = await csvResponse.text();
    console.debug('CSV content length:', csvContent.length);
    console.debug('CSV content preview:', csvContent.substring(0, 200));

    // Validate that the content is actually CSV, not HTML
    if (
      csvContent.trim().startsWith('<!DOCTYPE html') ||
      csvContent.trim().startsWith('<html') ||
      csvContent.includes('<style') ||
      csvContent.includes('<script')
    ) {
      console.error('CSV download error: Received HTML content instead of CSV', {
        reportId,
        url: response.data.generateCsvFileUrl,
        contentPreview: csvContent.substring(0, 200),
      });
      return res.status(500).json({
        error: 'Report generation failed. The CSV file contains invalid content. Please try again or contact support.',
      });
    }

    // Additional validation: Check if content looks like CSV
    if (!csvContent.includes(',') && !csvContent.includes('\n')) {
      console.error('CSV download error: Content does not appear to be CSV format', {
        reportId,
        url: response.data.generateCsvFileUrl,
        contentPreview: csvContent.substring(0, 200),
      });
      return res.status(500).json({
        error:
          'Report generation failed. The file does not contain valid CSV data. Please try again or contact support.',
      });
    }

    // Extract filename from URL or use default
    const url = new URL(response.data.generateCsvFileUrl);
    const filename = url.pathname.split('/').pop() || 'report.csv';

    // Ensure filename has .csv extension
    const finalFilename = filename.endsWith('.csv') ? filename : `${filename}.csv`;

    console.debug('Returning CSV file for Safari:', finalFilename);

    // Set headers for CSV download with Safari compatibility
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${finalFilename}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    // Safari-specific headers for better download handling
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    // Use actual content length from upstream or calculate it
    const actualContentLength = contentLength || Buffer.byteLength(csvContent, 'utf8').toString();
    res.setHeader('Content-Length', actualContentLength);

    // Return CSV content
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error('Safari CSV download error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message === 'Request timeout') {
        return res.status(504).json({ error: 'Request timeout - the report service is taking too long to respond' });
      }

      // Check if it's a GraphQL error
      if (error.message.includes('GraphQL') || error.message.includes('network')) {
        return res.status(503).json({ error: 'Report service is currently unavailable. Please try again later.' });
      }

      // Check if it's a fetch error
      if (error.message.includes('fetch')) {
        return res.status(502).json({ error: 'Failed to fetch report data from the backend service' });
      }
    }

    return res.status(500).json({ error: 'Internal server error' });
  }
}
