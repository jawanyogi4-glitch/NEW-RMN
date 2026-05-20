/** Unified offsite creatives that use the video upload + placement flow (includes CTV). */
export const isUnifiedVideoLikeAdType = (adType?: string | null): boolean =>
  adType === 'VIDEO' || adType === 'CTV';

/** Unified offsite creatives that use the audio upload + placement flow. */
export const isUnifiedAudioAdType = (adType?: string | null): boolean => adType === 'AUDIO';

export const UNIFIED_VIDEO_CREATIVE_HELPER = {
  SUPPORTED_SIZE: 500 * 1024,
  SUPPORTED_FORMAT: ['.mp4', '.webm', '.mov', '.avi'],
};

export const UNIFIED_VIDEO_BEST_PRACTICES = [
  'Use MP4 (H.264) when possible; minimum 1280×720 for HD placements.',
  'Keep file size within platform limits (check max file size in upload tooltip).',
  'Match aspect ratio to your target placements for best auto-assignment.',
  'Thumbnail is required for all video creatives; closed captions are required for CTV and recommended for accessibility.',
];
