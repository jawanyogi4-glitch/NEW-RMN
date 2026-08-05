import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import environments from '@/common/environments';
import logger from '@/common/logger';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import styles from '../styles/media-plans.module.scss';

type IframeToParentMessage =
  | { type: 'media-plans:embed:ready'; v?: number }
  | { type: 'media-plans:embed:reload-request'; v?: number; reason?: string };

type ParentToIframeMessage = {
  type: 'media-plans:embed:token';
  v: number;
  token: string;
};

const isMediaPlansMessage = (data: unknown): data is IframeToParentMessage => {
  if (typeof data !== 'object' || data === null) return false;
  const t = (data as { type?: unknown }).type;
  return t === 'media-plans:embed:ready' || t === 'media-plans:embed:reload-request';
};

const fetchMediaPlansToken = async (): Promise<string | null> => {
  const basePath = environments.BASE_PATH || '';
  const response = await fetch(`${basePath}/api/media-plans/session`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Media Plans session failed (${response.status})`);
  }
  const data = (await response.json()) as { token?: string };
  return data.token || null;
};

/**
 * Media Plans — embeds the Agent Carter media planning workspace as an iframe.
 *
 * Auth: the embedded app requests a token via postMessage handshake
 * (`media-plans:embed:ready` → `media-plans:embed:token`). The parent loads the
 * httpOnly `rmn_token` through `/api/media-plans/session` and posts it only to
 * the configured embed origin.
 *
 * Embed URL comes from app configs (`mediaPlansEmbedUrl`), with the build-time
 * env `MEDIA_PLANS_EMBED_URL` as a fallback.
 */
const MediaPlansContainer: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const { mediaPlansEmbedUrl } = useConfigs();

  const embedUrl = mediaPlansEmbedUrl || environments.MEDIA_PLANS_EMBED_URL;

  const mediaPlansOrigin = useMemo(() => {
    if (!embedUrl) return null;
    try {
      return new URL(embedUrl).origin;
    } catch {
      return null;
    }
  }, [embedUrl]);

  const postTokenToIframe = useCallback(async () => {
    if (!mediaPlansOrigin || !iframeRef.current?.contentWindow) return;

    try {
      const token = await fetchMediaPlansToken();
      if (!token) {
        logger.warn('Media Plans session returned no token');
        return;
      }

      const message: ParentToIframeMessage = {
        type: 'media-plans:embed:token',
        v: 1,
        token,
      };
      iframeRef.current.contentWindow.postMessage(message, mediaPlansOrigin);
    } catch (error) {
      logger.error('Failed to hand off Media Plans token', error);
    }
  }, [mediaPlansOrigin]);

  useEffect(() => {
    if (!mediaPlansOrigin) return undefined;

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== mediaPlansOrigin) return;
      if (!isMediaPlansMessage(event.data)) return;

      if (event.data.type === 'media-plans:embed:ready') {
        void postTokenToIframe();
        return;
      }

      if (event.data.type === 'media-plans:embed:reload-request') {
        logger.warn('Media Plans embed reload requested', event.data.reason);
        void postTokenToIframe();
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [mediaPlansOrigin, postTokenToIframe]);

  return (
    <div className={styles.media_plans_container}>
      {loading && (
        <div className={styles.media_plans_status} role="status" aria-live="polite">
          <LoadingDots text="Loading Media Plans…" variant="message" />
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={embedUrl}
        title="Media Plans"
        allow="clipboard-write"
        className={styles.media_plans_iframe}
        onLoad={() => setLoading(false)}
      />
    </div>
  );
};

export default MediaPlansContainer;
