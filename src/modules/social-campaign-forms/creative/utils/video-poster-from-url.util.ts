const DEFAULT_MAX_EDGE = 1280;

/**
 * Seeks a remote video and encodes a JPEG poster frame for upload as thumbnail.
 * Returns null if decode fails, CORS taints the canvas, or the operation is aborted.
 */
export function captureJpegPosterFromVideoUrl(
  videoUrl: string,
  signal?: AbortSignal | null,
  maxEdge = DEFAULT_MAX_EDGE,
): Promise<Blob | null> {
  const trimmed = typeof videoUrl === 'string' ? videoUrl.trim() : '';
  if (!trimmed) return Promise.resolve(null);

  return new Promise(resolve => {
    if (signal?.aborted) {
      resolve(null);
      return;
    }

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const canvas = document.createElement('canvas');

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      video.removeAttribute('src');
      video.load();
    };

    const settle = (result: Blob | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const onAbort = () => settle(null);

    const onError = () => settle(null);

    const onSeeked = () => {
      try {
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          settle(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          blob => {
            settle(blob);
          },
          'image/jpeg',
          0.92,
        );
      } catch {
        settle(null);
      }
    };

    const onLoadedMetadata = () => {
      if (signal?.aborted) {
        settle(null);
        return;
      }
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) {
        settle(null);
        return;
      }
      const scale = Math.min(1, maxEdge / Math.max(vw, vh));
      canvas.width = Math.max(1, Math.round(vw * scale));
      canvas.height = Math.max(1, Math.round(vh * scale));

      const dur =
        Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const t = dur > 0 ? Math.min(0.05, Math.max(dur / 1000, 0.001)) : 0.05;
      try {
        video.currentTime = t;
      } catch {
        settle(null);
      }
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    video.src = trimmed;
  });
}
