import type { NextApiRequest, NextApiResponse } from 'next';
import logger from '@/common/logger';
import { chatAgentUpstreamHeaders, forwardAgentSse, prepareChatAgentProxy } from './chat-agent-proxy';

type ApiResponse = {
  success: boolean;
  message?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<ApiResponse>) {
  const ctx = prepareChatAgentProxy(req, res);
  if (!ctx) return;

  if (req.method === 'GET') {
    const messageId = req.query.messageId as string | undefined;
    if (!messageId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required query parameter: messageId',
      });
    }

    try {
      const upstream = await fetch(
        `${ctx.baseUrl}/agents/${ctx.agentId}/invoke/stream/${encodeURIComponent(messageId)}`,
        {
          method: 'GET',
          headers: {
            ...chatAgentUpstreamHeaders(ctx),
            Accept: 'text/event-stream',
          },
        },
      );
      await forwardAgentSse(res, upstream, 'Agent stream reconnect');
    } catch (error: any) {
      const errorMessage = error.message || 'Error reconnecting to stream';
      logger.error(`Agent stream reconnect: ${errorMessage}`, error);
      if (!res.headersSent) {
        return res.status(500).json({ success: false, message: errorMessage });
      }
    }
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const contentType = req.headers['content-type'];
    if (!contentType?.includes('multipart/form-data')) {
      return res.status(400).json({ success: false, message: 'Invalid content type. Expected multipart/form-data' });
    }

    const chunks: Uint8Array[] = [];
    await new Promise<void>((resolve, reject) => {
      req.on('data', (chunk: Buffer) => {
        chunks.push(new Uint8Array(chunk.buffer));
      });
      req.on('end', () => resolve());
      req.on('error', reject);
    });

    const bodyBuffer = Buffer.concat(chunks);

    const upstream = await fetch(`${ctx.baseUrl}/agents/${ctx.agentId}/invoke`, {
      method: 'POST',
      headers: {
        ...chatAgentUpstreamHeaders(ctx),
        Accept: 'text/event-stream',
        'Content-Type': contentType,
        'Content-Length': bodyBuffer.length.toString(),
      },
      body: bodyBuffer as unknown as BodyInit,
    });

    await forwardAgentSse(res, upstream, 'Agent invoke');
  } catch (error: any) {
    const errorMessage = error.message || 'Error invoking agent';
    logger.error(`Chat agent SSE invoke: ${errorMessage}`, error);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: errorMessage,
      });
    }
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
