import React, { useRef, useState } from 'react';
import environments from '@/common/environments';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import styles from '../styles/media-plans.module.scss';

/**
 * Media Plans — embeds the Agent Carter media planning workspace as an iframe.
 * The embedded app is same-origin to itself (all API/SSE traffic goes through its
 * own host), so the parent only needs to provide the frame and real height.
 *
 * Embed URL comes from app configs (`mediaPlansEmbedUrl`), with the build-time
 * env `MEDIA_PLANS_EMBED_URL` as a fallback.
 */
const MediaPlansContainer: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const { mediaPlansEmbedUrl } = useConfigs();

  const embedUrl = mediaPlansEmbedUrl || environments.MEDIA_PLANS_EMBED_URL;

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
