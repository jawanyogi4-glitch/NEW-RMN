import type { StaticImageData } from 'next/image';
import { OffsiteAdType } from '@/common/constants';
import unifiedAudioAd from '@/assets/images/unified_ad_assets/unified_audio_ad.svg';
import unifiedCtvAd from '@/assets/images/unified_ad_assets/unified_ctv_ad.svg';
import unifiedDisplayAd from '@/assets/images/unified_ad_assets/unified_display_ad.svg';
import unifiedNativeAd from '@/assets/images/unified_ad_assets/unified_native_ad.svg';
import unifiedVideoAd from '@/assets/images/unified_ad_assets/unified_video_ad.svg';

export const UNIFIED_AD_TYPE_IMAGE: Record<OffsiteAdType, StaticImageData> = {
  [OffsiteAdType.AUDIO]: unifiedAudioAd,
  [OffsiteAdType.CTV]: unifiedCtvAd,
  [OffsiteAdType.DISPLAY]: unifiedDisplayAd,
  [OffsiteAdType.VIDEO]: unifiedVideoAd,
  [OffsiteAdType.NATIVE]: unifiedNativeAd,
};

export const DEFAULT_UNIFIED_AD_TYPE_IMAGE: StaticImageData = unifiedDisplayAd;

export const resolveUnifiedAdTypeImage = (value: string): StaticImageData =>
  UNIFIED_AD_TYPE_IMAGE[value as OffsiteAdType] ?? DEFAULT_UNIFIED_AD_TYPE_IMAGE;
