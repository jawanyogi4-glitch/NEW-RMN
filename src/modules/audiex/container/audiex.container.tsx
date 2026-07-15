import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudiexEmbedUrlResponse } from 'types';
import AudiexService from '@/services/audiex/audiex.service';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import logger from '@/common/logger';
import styles from '../styles/audiex.module.scss';

type IframeToParentMessage =
  | { type: 'audiex:embed:ready'; v?: number }
  | { type: 'audiex:embed:reload-request'; v?: number; reason?: string };

const isAudiexMessage = (data: unknown): data is IframeToParentMessage => {
  if (typeof data !== 'object' || data === null) return false;
  const t = (data as { type?: unknown }).type;
  return t === 'audiex:embed:ready' || t === 'audiex:embed:reload-request';
};

const AudiexContainer: React.FC = () => {
  const service = useMemo(() => new AudiexService(), []);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [session, setSession] = useState<AudiexEmbedUrlResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errored, setErrored] = useState<boolean>(false);
  const [ready, setReady] = useState<boolean>(false);

  const isGranted = session?.access === 'granted' && !!session.embedUrl;

  const audiexOrigin = useMemo(() => {
    if (!isGranted || !session?.embedUrl) return null;
    try {
      return new URL(session.embedUrl).origin;
    } catch {
      return null;
    }
  }, [isGranted, session?.embedUrl]);

  const mintSession = useCallback(async () => {
    setLoading(true);
    setErrored(false);
    setReady(false);
    try {
      const response = await service.getEmbedURL({ silent: true });
      if (!response) {
        setErrored(true);
        setSession(null);
        return;
      }
      setSession(response);
    } catch (e) {
      logger.error(e);
      setErrored(true);
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    mintSession();
  }, [mintSession]);

  useEffect(() => {
    if (!audiexOrigin) return undefined;

    const handler = async (event: MessageEvent) => {
      if (event.origin !== audiexOrigin) return;
      if (!isAudiexMessage(event.data)) return;

      if (event.data.type === 'audiex:embed:ready') {
        setReady(true);
        return;
      }

      if (event.data.type === 'audiex:embed:reload-request') {
        await mintSession();
      }
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [audiexOrigin, mintSession]);

  if (loading && !session) {
    return (
      <div className={styles.audiex_container}>
        <div className={styles.audiex_status} role="status" aria-live="polite">
          Loading Audiex…
        </div>
      </div>
    );
  }

  if (errored || !session) {
    return (
      <div className={styles.audiex_container}>
        <NoDataPlaceholder
          title="Unable to load Audiex"
          description="Something went wrong while loading the Audiex experience. Please try again."
        />
      </div>
    );
  }

  if (!isGranted) {
    return (
      <div className={styles.audiex_container}>
        <NoDataPlaceholder
          title={session.message ?? 'Access denied'}
          description={session.reason ? `Reason: ${session.reason}` : 'You do not have access to the Audiex experience.'}
        />
      </div>
    );
  }

  return (
    <div className={styles.audiex_container}>
      <iframe
        ref={iframeRef}
        key={session.embedUrl}
        src={session.embedUrl}
        title="Audiex activation"
        allow="clipboard-write"
        className={styles.audiex_iframe}
        data-ready={ready ? 'true' : 'false'}
      />
    </div>
  );
};

export default AudiexContainer;
