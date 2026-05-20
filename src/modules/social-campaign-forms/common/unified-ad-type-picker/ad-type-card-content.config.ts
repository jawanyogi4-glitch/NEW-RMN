import { OffsiteAdType } from '@/common/constants';

/** Copy and objective tags for unified ad type cards (matches product design). */
export const UNIFIED_AD_TYPE_CARD_META: Record<OffsiteAdType, { description: string; tags: string[] }> = {
  [OffsiteAdType.DISPLAY]: {
    description: 'Banners, rich media, interstitial. Best for awareness and retargeting.',
    tags: ['Awareness', 'Traffic', 'Conversion'],
  },
  [OffsiteAdType.VIDEO]: {
    description: 'Pre-roll, mid-roll, outstream, in-feed video. High-impact storytelling.',
    tags: ['Awareness', 'Video Views'],
  },
  [OffsiteAdType.NATIVE]: {
    description: 'In-feed sponsored content matching editorial style.',
    tags: ['Engagement', 'Traffic', 'Leads'],
  },
  [OffsiteAdType.CTV]: {
    description: 'Full-screen video on connected TVs. Non-skippable.',
    tags: ['Awareness', 'Video Views'],
  },
  [OffsiteAdType.AUDIO]: {
    description: 'Spots on streaming music, podcasts and radio.',
    tags: ['Awareness', 'Engagement'],
  },
};
