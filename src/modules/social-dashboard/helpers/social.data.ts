import { CampaignUpdate } from '../component/activity-udpate/activity-update.types';

export const SocialChannelMetricsData = [
  {
    name: 'Google',
    value: 10.3,
  },
  {
    name: 'Meta',
    value: 18.9,
  },
  {
    name: 'Yahoo',
    value: 15.7,
  },
  {
    name: 'TikTok',
    value: 8.2,
  },
  {
    name: 'LinkedIn',
    value: 6.8,
  },
];

export const RevenueSpendData = [
  {
    name: '22-07-01',
    uv: 4000,
    pv: -2400,
  },
  {
    name: '22-07-02',
    uv: -3000,
    pv: 1398,
  },
  {
    name: '22-07-03',
    uv: -2000,
    pv: -9800,
  },
  {
    name: '22-07-04',
    uv: 2780,
    pv: 3908,
  },
  {
    name: '22-07-05',
    uv: -1890,
    pv: 4800,
  },
  {
    name: '22-07-06',
    uv: 2390,
    pv: -3800,
  },
  {
    name: '22-07-07',
    uv: 3490,
    pv: 4300,
  },
];

export const OffsiteCampaignPerformanceChannelData = [
  {
    id: 1,
    campaignName: 'Google',
    channels: [
      {
        channelName: 'Google',
      },
      {
        channelName: 'Meta',
      },
    ],
    roas: 10.3,
    spend: 10.3,
    revenue: 10.3,
    ctr: 10.3,
    impressions: 10.3,
    clicks: 10.3,
    conversions: 10.3,
  },
  {
    id: 2,
    campaignName: 'Meta',
    channels: [
      {
        channelName: 'Google',
      },
    ],
    roas: 10.3,
    spend: 10.3,
    revenue: 10.3,
    ctr: 10.3,
    impressions: 10.3,
    clicks: 10.3,
    conversions: 10.3,
  },
  {
    id: 3,
    campaignName: 'Yahoo',
    channels: [
      {
        channelName: 'Google',
      },
    ],
    roas: 10.3,
    spend: 10.3,
    revenue: 10.3,
    ctr: 10.3,
    impressions: 10.3,
    clicks: 10.3,
    conversions: 10.3,
  },
  {
    id: 4,
    campaignName: 'TikTok',
    channels: [
      {
        channelName: 'Google',
      },
    ],
    roas: 10.3,
    spend: 10.3,
    revenue: 10.3,
    ctr: 10.3,
    impressions: 10.3,
    clicks: 10.3,
    conversions: 10.3,
  },
  {
    id: 5,
    campaignName: 'LinkedIn',
    channels: [
      {
        channelName: 'Google',
      },
    ],
    roas: 10.3,
    spend: 10.3,
    revenue: 10.3,
    ctr: 10.3,
    impressions: 10.3,
    clicks: 10.3,
    conversions: 10.3,
  },
];

export const mockUpdates: CampaignUpdate[] = [
  {
    id: '1',
    type: 'frequency_cap_increased',
    title: 'Frequency Cap Increased',
    description: "Frequency cap increased to X/day for campaign 'campaign_name' on channels, 'channels_name'.",
    timestamp: '12 July, 2025 09:20am',
    isNew: true,
  },
  {
    id: '2',
    type: 'creative_paused',
    title: 'Creative Paused',
    description:
      "Underperforming creative 'creative_name' paused in campaign 'campaign_name' on channels, 'channels_name'.",
    timestamp: '12 July, 2025 09:20am',
    isNew: true,
  },
  {
    id: '3',
    type: 'targeting_expanded',
    title: 'Targeting Expanded',
    description: "Targeting expanded with new locations for campaign 'campaign_name' on channels, 'channels_name'.",
    timestamp: '12 July, 2025 09:20am',
    isNew: true,
  },
  {
    id: '4',
    type: 'delete_creatives',
    title: 'Delete Creatives',
    description:
      "Underperforming creative 'creative_name' paused in campaign 'campaign_name' on channels, 'channels_name'.",
    timestamp: '12 July, 2025 09:20am',
    isNew: false,
  },
  {
    id: '5',
    type: 'targeting_expanded',
    title: 'Targeting Expanded',
    description: "Targeting expanded with new locations for campaign 'campaign_name' on channels, 'channels_name'.",
    timestamp: '12 July, 2025 09:20am',
    isNew: false,
  },
  {
    id: '6',
    type: 'targeting_expanded',
    title: 'Targeting Expanded',
    description: "Targeting expanded with new locations for campaign 'campaign_name' on channels, 'channels_name'.",
    timestamp: '12 July, 2025 09:20am',
    isNew: false,
  },
  //   {
  //     id: '7',
  //     type: 'targeting_expanded',
  //     title: 'Targeting Expanded',
  //     description: "Targeting expanded with new locations for campaign 'campaign_name' on channels, 'channels_name'.",
  //     timestamp: '12 July, 2025 09:20am',
  //     isNew: false,
  //   },
];
