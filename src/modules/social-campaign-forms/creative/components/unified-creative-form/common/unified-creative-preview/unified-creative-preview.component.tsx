import type { FC, SyntheticEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import MediaService from '@/services/media/media.service';
import styles from './unified-creative-preview.module.scss';

export type UnifiedCreativePreviewMediaType = 'image' | 'video';

export interface UnifiedCreativePreviewProps {
  /** Media URL to show; empty / null shows the empty state. */
  url?: string | null;
  /** Asset kind — controls image vs video rendering. */
  type?: UnifiedCreativePreviewMediaType;
}

const UnifiedCreativePreview: FC<UnifiedCreativePreviewProps> = ({ url, type = 'image' }) => {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  const hasMedia = Boolean(trimmed);
  const mediaService = useMemo(() => new MediaService(), []);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    setDims(null);
  }, [trimmed, type]);

  const onImageLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      setDims({ w: naturalWidth, h: naturalHeight });
    }
  };

  const onVideoMeta = (e: SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      setDims({ w: v.videoWidth, h: v.videoHeight });
    }
  };

  return (
    <div className={styles.root}>
      <div className={styles.panel}>
        <div className={styles.canvas}>
          {!hasMedia && (
            <div className={`${styles.card} ${styles.card_empty}`}>
              <div className={styles.empty}>
                <Typography variant="body-medium" color={carterColors['text-500']}>
                  Upload Creatives to preview Ad
                </Typography>
              </div>
            </div>
          )}
          {hasMedia && (
            <div className={styles.mediaPreview}>
              <div className={styles.mediaFrame}>
                {type === 'video' ? (
                  <video
                    key={trimmed}
                    className={styles.fullMedia}
                    preload="auto"
                    controls
                    autoPlay
                    loop
                    muted
                    playsInline
                    onLoadedMetadata={onVideoMeta}
                  >
                    <source src={trimmed} type="video/mp4" />
                  </video>
                ) : (
                  <img key={trimmed} src={trimmed} alt="" className={styles.fullMedia} onLoad={onImageLoad} />
                )}
              </div>
              {dims && (
                <div className={styles.meta}>
                  <Typography variant="body-medium" color={carterColors['text-500']}>
                    Aspect ratio: {mediaService.aspectRatioLabelFromDimensions(dims.w, dims.h)}
                  </Typography>
                  <Typography variant="body-medium" color={carterColors['text-500']}>
                    Dimensions: {dims.w} × {dims.h} px
                  </Typography>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnifiedCreativePreview;
