/** Unified offsite creatives that use the video upload + placement flow (includes CTV). */
export const isUnifiedVideoLikeAdType = (adType?: string | null): boolean => adType === 'VIDEO' || adType === 'CTV';

/** Unified offsite creatives that use the audio upload + placement flow. */
export const isUnifiedAudioAdType = (adType?: string | null): boolean => adType === 'AUDIO';

export const UNIFIED_VIDEO_CREATIVE_HELPER = {
  SUPPORTED_SIZE: 500 * 1024,
  SUPPORTED_FORMAT: ['.mp4', '.webm', '.mov', '.avi'],
};
