import type { NextApiRequest, NextApiResponse } from 'next';
import logger from '@/common/logger';
import { chatAgentUpstreamHeaders, prepareChatAgentProxy } from './chat-agent-proxy';

type ApiResponse = {
  success: boolean;
  data?: any;
  message?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const ctx = prepareChatAgentProxy(req, res);
  if (!ctx) return;

  const { query, variables } = req.body;

  if (!query) {
    return res.status(400).json({
      success: false,
      message: 'Missing required field: query',
    });
  }

  try {
    const response = await fetch(`${ctx.baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        ...chatAgentUpstreamHeaders(ctx),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    if (!response.ok) {
      logger.error(`GraphQL request failed with status ${response.status}`);
      return res.status(response.status).json({
        success: false,
        message: `GraphQL request failed: ${response.statusText}`,
      });
    }

    const data = await response.json();
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error: any) {
    const errorMessage = error.message || 'Error executing GraphQL query';
    logger.error(`GraphQL error: ${errorMessage}`, error);

    return res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
}
