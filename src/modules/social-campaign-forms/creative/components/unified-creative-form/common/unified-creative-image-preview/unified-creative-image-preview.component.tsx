import type { FC, SyntheticEvent } from 'react';
import { useEffect, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './unified-creative-image-preview.module.scss';

export interface UnifiedCreativeImagePreviewProps {
  url: string;
  fileName?: string;
  /** Human-readable size (e.g. `20 MB`). When omitted, blob URLs may infer size locally. */
  fileSizeLabel?: string;
  onClear?: () => void;
}

function displayNameFromUrl(url: string): string {
  try {
    if (url.startsWith('blob:')) {
      const parts = url.split('/');
      const last = parts.at(-1) ?? '';
      return last ? `Image (${last.slice(0, 8)}…)` : 'Image';
    }
    const path = new URL(url, 'https://placeholder.local').pathname;
    const leaf = path.split('/').pop() ?? 'Image';
    return decodeURIComponent(leaf.split('?')[0] || leaf);
  } catch {
    const leaf = url.split('/').pop() ?? 'Image';
    return decodeURIComponent(leaf.split('?')[0] || leaf);
  }
}

function formatInferredFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = bytes / (1024 * 1024);
  const s = mb >= 10 ? mb.toFixed(0) : mb.toFixed(1);
  return `${s.replace(/\.0$/, '')} MB`;
}

const UnifiedCreativeImagePreview: FC<UnifiedCreativeImagePreviewProps> = ({
  url,
  fileName: fileNameProp,
  fileSizeLabel: fileSizeLabelProp,
  onClear,
}) => {
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [inferredSizeLabel, setInferredSizeLabel] = useState('');

  const displayName = fileNameProp ?? displayNameFromUrl(url);
  const sizeLabel = fileSizeLabelProp?.trim() || inferredSizeLabel;

  useEffect(() => {
    setDims(null);
    setInferredSizeLabel('');
  }, [url]);

  useEffect(() => {
    if (fileSizeLabelProp?.trim()) return;
    if (!url.startsWith('blob:')) return;
    let cancelled = false;
    void fetch(url)
      .then(r => r.blob())
      .then(b => {
        if (!cancelled && b.size > 0) {
          setInferredSizeLabel(formatInferredFileSize(b.size));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [url, fileSizeLabelProp]);

  const onImgLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      setDims({ w: naturalWidth, h: naturalHeight });
    }
  };

  const showMetaRow = Boolean(sizeLabel || dims);

  return (
    <div className={styles.shell}>
      <div className={styles.card}>
        <div className={styles.thumbWrap}>
          <img className={styles.thumb} src={url} alt={displayName} loading="lazy" onLoad={onImgLoad} />
        </div>
        <div className={styles.main}>
          <div className={styles.titleRow}>
            <Typography trimLength={40} variant="caption-semibold" color={carterColors['text-900']}>
              {displayName}
            </Typography>
          </div>
          {showMetaRow ? (
            <div className={styles.metaRow}>
              {sizeLabel ? (
                <Typography variant="caption-regular" color={carterColors['text-500']}>
                  {sizeLabel}
                </Typography>
              ) : null}
              {sizeLabel && dims ? <span className={styles.dot} aria-hidden /> : null}
              {dims ? (
                <Typography variant="caption-regular" color={carterColors['text-500']}>
                  {`Size ${dims.w}×${dims.h}`}
                </Typography>
              ) : null}
            </div>
          ) : null}
        </div>
        {typeof onClear === 'function' ? (
          <button type="button" className={styles.dismissBtn} onClick={onClear} aria-label="Remove file">
            <CloseIcon size={14} color={carterColors['text-800']} />
          </button>
        ) : null}
      </div>
    </div>
  );
};

export default UnifiedCreativeImagePreview;
