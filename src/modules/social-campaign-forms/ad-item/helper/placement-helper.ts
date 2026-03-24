import { useMemo, useState } from 'react';
import useSWR from 'swr';
import AdvertiserService from '@/services/advertisers/advertisers.service';

export const PLACEMENTS = [
  // Facebook Feed
  {
    placement_id: 'DESKTOP_FEED_STANDARD',
    label: 'Facebook Feed Desktop',
    devices: ['DESKTOP'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL', 'COLLECTION'],
    aspect_ratio: ['1:1', '4:5'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'MOBILE_FEED_STANDARD',
    label: 'Facebook Feed Mobile',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL', 'COLLECTION'],
    aspect_ratio: ['1:1', '4:5'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'MOBILE_FEED_BASIC',
    label: 'Facebook Feed Mobile Basic',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1', '4:5'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'FACEBOOK_PROFILE_FEED_DESKTOP',
    label: 'Facebook Profile Feed Desktop',
    devices: ['DESKTOP'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'FACEBOOK_PROFILE_FEED_MOBILE',
    label: 'Facebook Profile Feed Mobile',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Facebook Marketplace
  {
    placement_id: 'MARKETPLACE_MOBILE',
    label: 'Facebook Marketplace',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Facebook Right Column
  {
    placement_id: 'RIGHT_COLUMN_STANDARD',
    label: 'Facebook Right Column',
    devices: ['DESKTOP'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Facebook Business Explore
  {
    placement_id: 'BIZ_DISCO_FEED_MOBILE',
    label: 'Facebook Business Explore',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Facebook Stories
  {
    placement_id: 'FACEBOOK_STORY_MOBILE',
    label: 'Facebook Stories',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },
  {
    placement_id: 'FACEBOOK_STORY_STICKER_MOBILE',
    label: 'Facebook Stories Sticker',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },

  // Instagram Feed
  {
    placement_id: 'INSTAGRAM_STANDARD',
    label: 'Instagram Feed',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1', '4:5'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'INSTAGRAM_FEED_WEB',
    label: 'Instagram Feed Web',
    devices: ['DESKTOP'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1', '4:5'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'INSTAGRAM_FEED_WEB_M_SITE',
    label: 'Instagram Feed Mobile Web',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1', '4:5'],
    resolution: '1080x1080',
  },

  // Instagram Profile Feed
  {
    placement_id: 'INSTAGRAM_PROFILE_FEED',
    label: 'Instagram Profile Feed',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Instagram Explore
  {
    placement_id: 'INSTAGRAM_EXPLORE_CONTEXTUAL',
    label: 'Instagram Explore Contextual',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'INSTAGRAM_EXPLORE_IMMERSIVE',
    label: 'Instagram Explore Immersive',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Instagram Explore Home
  {
    placement_id: 'INSTAGRAM_EXPLORE_GRID_HOME',
    label: 'Instagram Explore Home',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Instagram Stories
  {
    placement_id: 'INSTAGRAM_STORY',
    label: 'Instagram Stories',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },
  {
    placement_id: 'INSTAGRAM_STORY_EFFECT_TRAY',
    label: 'Instagram Stories Effect Tray',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },
  {
    placement_id: 'INSTAGRAM_STORY_WEB',
    label: 'Instagram Stories Web',
    devices: ['DESKTOP'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },
  {
    placement_id: 'INSTAGRAM_STORY_WEB_M_SITE',
    label: 'Instagram Stories Mobile Web',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },

  // Instagram Search Results
  {
    placement_id: 'INSTAGRAM_SEARCH_CHAIN',
    label: 'Instagram Search Chain',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'INSTAGRAM_SEARCH_GRID',
    label: 'Instagram Search Grid',
    devices: ['MOBILE'],
    platform: 'INSTAGRAM',
    formats: ['IMAGE', 'VIDEO', 'CAROUSEL'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },

  // Messenger
  {
    placement_id: 'MESSENGER_MOBILE_INBOX_MEDIA',
    label: 'Messenger Inbox',
    devices: ['MOBILE'],
    platform: 'MESSENGER',
    formats: ['IMAGE'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'MESSENGER_MOBILE_STORY_MEDIA',
    label: 'Messenger Stories',
    devices: ['MOBILE'],
    platform: 'MESSENGER',
    formats: ['IMAGE'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },

  // Additional Requested Placements
  {
    placement_id: 'FACEBOOK_REELS_BANNER',
    label: 'Facebook Reels Banner',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'FACEBOOK_REELS_BANNER_DESKTOP',
    label: 'Facebook Reels Banner Desktop',
    devices: ['DESKTOP'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'FACEBOOK_REELS_BANNER_FULLSCREEN_IOS',
    label: 'Facebook Reels Banner Fullscreen iOS',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['9:16'],
    resolution: '1080x1920',
  },
  {
    placement_id: 'INSTANT_ARTICLE_STANDARD',
    label: 'Facebook Instant Articles',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE', 'VIDEO'],
    aspect_ratio: ['1:1', '16:9'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'JOB_BROWSER_DESKTOP',
    label: 'Facebook Job Browser Desktop',
    devices: ['DESKTOP'],
    platform: 'FACEBOOK',
    formats: ['IMAGE'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
  {
    placement_id: 'JOB_BROWSER_MOBILE',
    label: 'Facebook Job Browser Mobile',
    devices: ['MOBILE'],
    platform: 'FACEBOOK',
    formats: ['IMAGE'],
    aspect_ratio: ['1:1'],
    resolution: '1080x1080',
  },
];

export const useSourceDomainForAdvertisers = ({ brandId }: { brandId: string }) => {
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [localDomains, setLocalDomains] = useState<Array<string>>([]);

  useSWR(
    brandId ? { key: 'advertiser-details-for-unified-ad-item', advertiserId: brandId, setLocalDomains } : null,
    payload =>
      advertiserService.getAdvertisersForDspAccounts({
        page: 1,
        pageSize: 1,
        filters: { advertiserIds: [payload.advertiserId] },
      }),
    {
      onSuccess: response => {
        if (Number(response?.data?.advertisersForDspAccounts?.content.length) > 0) {
          const availableDomains = response?.data?.advertisersForDspAccounts?.content?.[0]?.domains ?? [];
          setLocalDomains(availableDomains);
        }
      },
    },
  );

  return {
    list: localDomains,
    setLocalDomains,
  };
};
