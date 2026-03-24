import { CampaignObjective } from 'types';
import Image from 'next/image';
import AwarenessIcon from '@/assets/images/awareness-icon.svg';
import TrafficIcon from '@/assets/images/traffic-icon.svg';
import ConversionIcon from '@/assets/images/conversion-icon.svg';

export const CAMPAIGN_OBJECTIVE = [
  {
    label: 'Awareness',
    value: CampaignObjective.Awareness,
    content: 'Reach as many people as possible to introduce your brand, product, or message.',
    image: <Image src={AwarenessIcon} alt="Awareness" height={50} width={50} />,
  },
  {
    label: 'Traffic',
    value: CampaignObjective.Traffic,
    content:
      'Drive users to your website, landing page, or app to explore your offering and take the next step. Perfect for engagement-focused goals.',
    image: <Image src={TrafficIcon} alt="traffic" height={50} width={50} />,
  },
  {
    label: 'Conversion',
    value: CampaignObjective.Conversions,
    content:
      'Encourage users to complete specific actions like purchases or sign-ups. Best suited for performance and ROI-driven campaigns.',
    image: <Image src={ConversionIcon} alt="conversion" height={50} width={50} />,
  },
];

export const UNIFIED_VIDEO_CREATIVE_HELPER = {
  SUPPORTED_SIZE: 500 * 1024,
  SUPPORTED_FORMAT: ['.mp4', '.webm', '.mov', '.avi'],
};
