import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getEmbedSDK, LookerEmbedCookielessSessionData, LookerEmbedCookielessTokenData } from '@looker/embed-sdk';
import DataLoader from '@/components/data-loader/data-loader.component';
import logger from '@/common/logger';
import LookerEmbedService from '@/services/looker-insights/looker-embed.service';
import { getInsightErrorMessage } from '@/services/looker-insights/looker-insight.errors';
import styles from './looker-embed.module.scss';

type Props = {
  dashboardId: string | number;
  userId: string;
  accountId: string;
  filters?: Record<string, string>;
};

const extractHost = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

const extractLookerDashboardId = (url: string): string | null => {
  try {
    const match = new URL(url).pathname.match(/dashboards(?:-next)?\/([^/?#]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
};

const LookerEmbed: React.FC<Props> = ({ dashboardId, userId, accountId, filters }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const service = useMemo(() => new LookerEmbedService(), []);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    setLoading(true);
    setError(null);

    let cancelled = false;

    const generateTokens = (tokens: LookerEmbedCookielessTokenData): Promise<LookerEmbedCookielessSessionData> =>
      service.generateTokens(tokens, userId);

    (async () => {
      try {
        const session = await service.acquireSession(dashboardId, { userId, accountId, filters });
        if (cancelled || !containerRef.current) return;

        const lookerDashboardId = extractLookerDashboardId(session.looker_url);
        if (!lookerDashboardId) {
          throw new Error(`Could not extract Looker dashboard id from ${session.looker_url}`);
        }

        const sdk = getEmbedSDK();
        sdk.initCookieless(extractHost(session.looker_url), () => Promise.resolve(session), generateTokens);

        const connection = sdk
          .createDashboardWithId(lookerDashboardId)
          .withClassName(styles.frame)
          .appendTo(containerRef.current)
          .on('dashboard:loaded', () => setLoading(false))
          .on('session:status', e => {
            if (!(e as { session_alive?: boolean }).session_alive) {
              logger.warn('Looker embed session expired');
            }
          });

        await connection.build().connect();
      } catch (err) {
        const errMessage =
          (err as Error)?.message ||
          getInsightErrorMessage((err as { data?: unknown })?.data) ||
          'Failed to load dashboard';
        if (!cancelled) {
          setError(errMessage);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      containerRef.current?.replaceChildren();
      getEmbedSDK().clearSession();
    };
  }, [service, dashboardId, userId, accountId, filters]);

  return (
    <div className={styles.container}>
      {loading && !error && (
        <div className={styles.loader}>
          <DataLoader />
        </div>
      )}
      {error && <div className={styles.error}>{error}</div>}
      <div ref={containerRef} className={styles.embed} />
    </div>
  );
};

export default LookerEmbed;
