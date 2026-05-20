import type { FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import UnifiedCreativeAudioPreview, {
  type UnifiedCreativeAudioVariant,
} from '../unified-creative-audio-preview/unified-creative-audio-preview.component';
import UnifiedCreativeOtherFilePreview from '../unified-creative-other-file-preview/unified-creative-other-file-preview.component';
import styles from './unified-creative-asset-preview.module.scss';

export type UnifiedCreativeAssetType = 'audio' | 'video' | 'image' | 'other';

export type { UnifiedCreativeAudioVariant } from '../unified-creative-audio-preview/unified-creative-audio-preview.component';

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

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  let u = 0;
  let n = bytes;
  while (n >= 1024 && u < units.length - 1) {
    n /= 1024;
    u += 1;
  }
  const digits = u === 0 ? 0 : n >= 10 ? 0 : 1;
  return `${n.toFixed(digits)} ${units[u]}`;
}

export interface UnifiedCreativeAssetPreviewProps {
  url?: string;
  assetType: UnifiedCreativeAssetType;
  onClear?: () => void;
  audioVariant?: UnifiedCreativeAudioVariant;
  audioFileName?: string;
  /** Shown when assetType is `other`. */
  otherFileName?: string;
  /** Image banner: overrides filename derived from URL. */
  imageFileName?: string;
  /** Image banner: optional file size (bytes) for the metadata line. */
  imageByteSize?: number;
}

type ImageDims = { w: number; h: number };

function bytesFromMetadataRecord(meta: unknown): number | null {
  if (!meta || typeof meta !== 'object') {
    return null;
  }
  const m = meta as Record<string, unknown>;
  const raw = m.fileSize ?? m.file_size ?? m.size ?? m.FileSize;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return raw;
  }
  if (typeof raw === 'string') {
    const n = Number.parseFloat(raw);
    if (Number.isFinite(n) && n >= 0) {
      return n;
    }
  }
  return null;
}

function dimensionsFromMetadataRecord(meta: unknown): ImageDims | null {
  if (!meta || typeof meta !== 'object') {
    return null;
  }
  const m = meta as Record<string, unknown>;
  const wRaw = m.width ?? m.Width;
  const hRaw = m.height ?? m.Height;
  const w = typeof wRaw === 'number' ? wRaw : Number.parseFloat(String(wRaw ?? ''));
  const h = typeof hRaw === 'number' ? hRaw : Number.parseFloat(String(hRaw ?? ''));
  if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
    return { w: Math.round(w), h: Math.round(h) };
  }
  return null;
}

const ImageCompositionBanner: FC<{
  url: string;
  fileName?: string;
  byteSize?: number;
  onClear?: () => void;
}> = ({ url, fileName, byteSize, onClear }) => {
  const [dimsFromImage, setDimsFromImage] = useState<ImageDims | null>(null);
  const [dimsFromMeta, setDimsFromMeta] = useState<ImageDims | null>(null);
  const [fetchedBytes, setFetchedBytes] = useState<number | null>(null);
  const mediaService = useMemo(() => new MediaService(), []);

  useEffect(() => {
    setDimsFromImage(null);
    setDimsFromMeta(null);
  }, [url]);

  useEffect(() => {
    setFetchedBytes(null);
    if (byteSize !== undefined) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      const meta = await mediaService.peekMediaMetadata(url);
      if (cancelled) return;
      const fromApi = bytesFromMetadataRecord(meta);
      if (fromApi != null) {
        setFetchedBytes(fromApi);
      }
      const fromMetaDims = dimensionsFromMetadataRecord(meta);
      if (fromMetaDims != null) {
        setDimsFromMeta(fromMetaDims);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [url, byteSize, mediaService]);

  const title = fileName?.trim() || displayNameFromUrl(url);
  const effectiveBytes = byteSize !== undefined ? byteSize : fetchedBytes;
  /** Prefer decoded pixel dimensions from the image; fall back to API metadata until load. */
  const displayDims = dimsFromImage ?? dimsFromMeta;

  const metaParts: string[] = [];
  if (effectiveBytes != null) {
    metaParts.push(`${formatFileSize(effectiveBytes)}`);
  }
  if (displayDims) {
    metaParts.push(`Size ${displayDims.w}×${displayDims.h}`);
  }

  const metaLine = metaParts.join(' • ');

  return (
    <div className={styles.compositionCard}>
      <img
        key={url}
        src={url}
        alt=""
        className={styles.compositionThumb}
        onLoad={e => {
          const el = e.currentTarget;
          setDimsFromImage({ w: el.naturalWidth, h: el.naturalHeight });
        }}
      />
      <div className={styles.compositionBody}>
        <div className={styles.compositionTitle}>
          <Typography variant="body-semibold" color={carterColors['text-800']} trimLength={48}>
            {title}
          </Typography>
        </div>
        {metaLine ? (
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            {metaLine}
          </Typography>
        ) : null}
      </div>
      {typeof onClear === 'function' ? (
        <button type="button" className={styles.compositionClear} onClick={onClear} aria-label="Remove file">
          <CloseIcon size={18} color={carterColors['text-800']} />
        </button>
      ) : null}
    </div>
  );
};

const UnifiedCreativeAssetPreview: FC<UnifiedCreativeAssetPreviewProps> = ({
  url,
  assetType,
  onClear,
  audioVariant = 'default',
  audioFileName,
  otherFileName,
  imageFileName,
  imageByteSize,
}) => {
  const showClear = typeof onClear === 'function';
  /** Video and `other` use the fixed-height slot. */
  const boundedVisualSlot = assetType === 'video' || assetType === 'other';

  if (assetType === 'image') {
    if (!url) {
      return null;
    }
    return (
      <div className={styles.root} data-asset-type="image">
        <div className={styles.panel}>
          <div className={styles.canvas}>
            <div className={styles.mediaWrap}>
              <div className={styles.mediaFrame}>
                <ImageCompositionBanner
                  url={url}
                  fileName={imageFileName}
                  byteSize={imageByteSize}
                  onClear={showClear ? onClear : undefined}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root} data-bounded={boundedVisualSlot ? true : undefined} data-asset-type={assetType}>
      <div className={styles.panel}>
        <div className={styles.canvas}>
          <div className={styles.mediaWrap}>
            <div className={styles.mediaFrame}>
              {showClear && assetType === 'video' && (
                <div className={styles.clearBtnWrap}>
                  <Button
                    type="button"
                    variant="danger"
                    size="small"
                    icon={<CloseIcon color={carterColors['red-700']} />}
                    onClick={onClear}
                    aria-label="Remove file"
                  />
                </div>
              )}
              {assetType === 'video' && (
                <video key={url} className={styles.media} src={url} controls playsInline preload="metadata" />
              )}
              {assetType === 'audio' && url && (
                <UnifiedCreativeAudioPreview
                  url={url}
                  variant={audioVariant}
                  fileName={audioFileName}
                  onClear={showClear ? onClear : undefined}
                />
              )}
              {assetType === 'other' && (
                <UnifiedCreativeOtherFilePreview
                  fileName={otherFileName?.trim() || 'File'}
                  onClear={showClear ? onClear : undefined}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedCreativeAssetPreview;
