import type { NextApiRequest, NextApiResponse } from 'next';
import logger from '@/common/logger';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';
import environments from '@/common/environments';

export type ChatAgentProxyContext = {
  rmnToken: string;
  userApiKey: string;
  baseUrl: string;
  agentId: string;
};

/**
 * Validates RMN cookie, user API key, and agent URL config. Sends JSON error and returns null on failure.
 */
export function prepareChatAgentProxy(
  req: NextApiRequest,
  res: NextApiResponse,
): ChatAgentProxyContext | null {
  const rmnToken = req.cookies[ACCESS_TOKEN_COOKIE];
  if (!rmnToken) {
    res.status(401).json({ success: false, message: 'Unauthorized: RMN token required' });
    return null;
  }

  const userApiKey = environments.NAVIOS_USER_API_KEY;
  if (!userApiKey) {
    logger.error('NAVIOS_USER_API_KEY not configured');
    res.status(500).json({ success: false, message: 'Chat agent user API key not configured' });
    return null;
  }

  const baseUrl = environments.NAVIOS_CHAT_BASE_URL?.trim();
  const agentId = environments.NAVIOS_CHAT_AGENT_ID?.trim();
  if (!baseUrl || !agentId) {
    logger.error('Chat agent config missing: set NAVIOS_CHAT_BASE_URL and NAVIOS_CHAT_AGENT_ID');
    res.status(500).json({ success: false, message: 'Agent configuration not available' });
    return null;
  }

  return { rmnToken, userApiKey, baseUrl, agentId };
}

export function chatAgentUpstreamHeaders(ctx: ChatAgentProxyContext): HeadersInit {
  return {
    'x-user-api-key': ctx.userApiKey,
    'X-Tenant-Token': ctx.rmnToken,
  };
}

export async function pipeUpstreamSse(res: NextApiResponse, upstream: Response): Promise<void> {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  if (!upstream.body) {
    res.end();
    return;
  }

  const reader = upstream.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
      if (typeof (res as any).flush === 'function') {
        (res as any).flush();
      }
    }
  } catch (streamError) {
    logger.error('SSE pipe error:', streamError);
  } finally {
    res.end();
  }
}

/**
 * If upstream is OK, pipes SSE to the client. Otherwise sends JSON error (unless headers already sent).
 */
export async function forwardAgentSse(
  res: NextApiResponse,
  upstream: Response,
  logLabel: string,
): Promise<void> {
  if (!upstream.ok) {
    logger.error(`${logLabel} failed with status ${upstream.status}`);
    if (!res.headersSent) {
      res.status(upstream.status).json({
        success: false,
        message: `${logLabel}: ${upstream.statusText}`,
      });
    }
    return;
  }
  await pipeUpstreamSse(res, upstream);
}
