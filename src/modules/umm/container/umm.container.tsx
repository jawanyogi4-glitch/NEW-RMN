import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import logger from '@/common/logger';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import styles from '../styles/umm.module.scss';

type IframeToParentMessage =
  | { type: 'umm:embed:ready'; v?: number }
  | { type: 'umm:embed:reload-request'; v?: number; reason?: string }
  | { type: 'umm:embed:overlay'; v?: number; active?: boolean }
  | { type: 'umm:embed:tab'; v?: number; active?: string }
  | { type: 'umm:embed:nav'; v?: number };

const isUmmMessage = (data: unknown): data is IframeToParentMessage => {
  if (typeof data !== 'object' || data === null) return false;
  const t = (data as { type?: unknown }).type;
  return (
    t === 'umm:embed:ready' ||
    t === 'umm:embed:reload-request' ||
    t === 'umm:embed:overlay' ||
    t === 'umm:embed:tab' ||
    t === 'umm:embed:nav'
  );
};

const UMMContainer: React.FC = () => {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState<boolean>(false);
  const [overlayActive, setOverlayActive] = useState(false);

  // Active screen is driven by ?tab from the RMN sidebar sub-items (option A).
  const activeTab = typeof router.query.tab === 'string' ? router.query.tab : 'pixel-setup';

  // Embed URL + tenant come from app configs (ummEmbedUrl / ummTenantId), so local vs
  // dev vs prod differ without a code change. Falls back to the local-dev admin-web.
  // ssoStub=true is enabled in dev, so we pass a dummy token and long expiration.
  const { ummEmbedUrl, ummTenantId } = useConfigs();
  const embedUrl = useMemo(() => {
    // Env override wins (local Wave1 dev), then app configs, then local fallback.
    const base = process.env.NEXT_PUBLIC_UMM_EMBED_URL || ummEmbedUrl || 'http://localhost:8060/embed';
    const tenantId = process.env.NEXT_PUBLIC_UMM_TENANT_ID || ummTenantId || 'CRT-61CC-0262';
    const ssoToken = 'dummy_rmn_sso_token';
    const expires = '2147483647'; // Far future expiration unix timestamp
    return `${base}?sso_token=${ssoToken}&tenant_id=${tenantId}&expires=${expires}`;
  }, [ummEmbedUrl, ummTenantId]);

  const ummOrigin = useMemo(() => {
    try {
      return new URL(embedUrl).origin;
    } catch {
      return null;
    }
  }, [embedUrl]);

  const onMessage = useCallback(
    (event: MessageEvent) => {
      if (!ummOrigin || event.origin !== ummOrigin) return;
      if (!isUmmMessage(event.data)) return;

      if (event.data.type === 'umm:embed:ready') {
        setReady(true);
      } else if (event.data.type === 'umm:embed:overlay') {
        setOverlayActive(!!event.data.active);
      } else if (event.data.type === 'umm:embed:reload-request') {
        logger.warn('UMM embed reload requested', event.data.reason);
      } else if (event.data.type === 'umm:embed:tab') {
        // Child self-navigated (e.g. an in-screen link) - reflect it in the URL so the
        // RMN sidebar highlights the right sub-item.
        const t = event.data.active;
        if (t && t !== router.query.tab) {
          router.replace({ pathname: ROUTES.UMM, query: { tab: t } }, undefined, { shallow: true });
        }
      }
    },
    [ummOrigin, router],
  );

  // Push the active tab into the iframe whenever the sidebar changes ?tab.
  useEffect(() => {
    if (!ready || !ummOrigin) return;
    iframeRef.current?.contentWindow?.postMessage({ type: 'umm:embed:set-tab', tab: activeTab }, ummOrigin);
  }, [ready, activeTab, ummOrigin]);

  useEffect(() => {
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onMessage]);

  useEffect(() => {
    setReady(false);
    setOverlayActive(false);
  }, [embedUrl]);

  return (
    <>
      {overlayActive && <div className={styles.umm_backdrop} aria-hidden />}
      <div className={[styles.umm_container, overlayActive ? styles.umm_container_elevated : ''].filter(Boolean).join(' ')}>
        <iframe
          ref={iframeRef}
          key={embedUrl}
          src={embedUrl}
          title="Unified Measurement Module"
          allow="clipboard-write"
          className={styles.umm_iframe}
          data-ready={ready ? 'true' : 'false'}
        />
      </div>
    </>
  );
};

export default UMMContainer;
