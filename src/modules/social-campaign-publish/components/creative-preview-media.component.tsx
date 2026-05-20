import { FC, useEffect, useRef } from 'react';

/**
 * True when the URL is very likely a direct video file suitable for a <video> preview
 * (not an image and not VAST XML).
 */
export const isLikelyDirectVideoPreviewUrl = (url: string | undefined | null): boolean => {
  if (!url || typeof url !== 'string') return false;
  const path = url.split(/[?#]/)[0].toLowerCase();
  if (/\.(mp4|m4v|webm|ogg|ogv|mov|m3u8|mpd)$/.test(path)) return true;
  if (/\/file\/file\.mp4$/i.test(path)) return true;
  return false;
};

/** Direct audio file URLs suitable for <audio> preview (excludes `.webm`, which is treated as video above). */
export const isLikelyDirectAudioPreviewUrl = (url: string | undefined | null): boolean => {
  if (!url || typeof url !== 'string') return false;
  const path = url.split(/[?#]/)[0].toLowerCase();
  return /\.(mp3|mpeg|mpga|ogg|oga|wav|m4a|aac|flac|opus)$/.test(path);
};

export interface CreativePreviewMediaProps {
  src: string;
  className?: string;
  /** Use on clickable parents so the video does not steal pointer events */
  videoPointerEventsNone?: boolean;
  /**
   * When true and the URL is a direct video, render native controls for inline playback
   * (e.g. expanded creative detail). Thumbnail cards should omit this.
   */
  controls?: boolean;
}

/**
 * Renders a static preview: <img> for image URLs, <video> for likely direct video URLs
 * (MP4 in <img> fails — this is the common VAST-resolved / placementAssets case).
 */
export const CreativePreviewMedia: FC<CreativePreviewMediaProps> = ({
  src,
  className,
  videoPointerEventsNone = false,
  controls = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVideo = isLikelyDirectVideoPreviewUrl(src);

  useEffect(() => {
    if (!isVideo || controls) return;
    const v = videoRef.current;
    if (!v) return;

    const onLoadedMetadata = () => {
      try {
        const dur = v.duration;
        const t = Number.isFinite(dur) && dur > 0 ? Math.min(0.05, Math.max(dur / 1000, 0.001)) : 0.05;
        v.currentTime = t;
      } catch {
        /* decoding / seek may fail for some streams */
      }
    };

    v.addEventListener('loadedmetadata', onLoadedMetadata);
    return () => v.removeEventListener('loadedmetadata', onLoadedMetadata);
  }, [src, isVideo, controls]);

  if (!isVideo) {
    return <img src={src} alt="" className={className} />;
  }

  if (controls) {
    return (
      <video
        ref={videoRef}
        src={src}
        className={className}
        controls
        playsInline
        preload="metadata"
      />
    );
  }

  return (
    <video
      ref={videoRef}
      src={src}
      className={className}
      muted
      playsInline
      preload="metadata"
      tabIndex={-1}
      aria-hidden
      style={videoPointerEventsNone ? { pointerEvents: 'none' } : undefined}
    />
  );
};
