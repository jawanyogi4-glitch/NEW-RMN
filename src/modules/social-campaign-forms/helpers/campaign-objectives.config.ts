/** Keys used to render the matching Lucide icon for each objective card */
export type CampaignObjectiveLogoKey =
  | 'awareness'
  | 'traffic'
  | 'conversion'
  | 'engagement'
  | 'app_installs'
  | 'video_views'
  | 'lead_generation';

export enum CampaignObjective {
  Awareness = 'AWARENESS',
  Conversions = 'CONVERSIONS',
  Traffic = 'TRAFFIC',
  Engagement = 'ENGAGEMENT',
  AppInstalls = 'APP_INSTALLS',
  VideoViews = 'VIDEO_VIEWS',
  LeadGeneration = 'LEAD_GENERATION',
}

export type CampaignObjectiveOption = {
  name: string;
  value: CampaignObjective;
  isEnabled: boolean;
  logoKey: CampaignObjectiveLogoKey;
  /** Metric / goal chips shown on the card (UI labels) */
  supportedBidStrategyGoals: string[];
  content: string;
};

export const CAMPAIGN_OBJECTIVES: CampaignObjectiveOption[] = [
  {
    name: 'Awareness',
    value: CampaignObjective.Awareness,
    isEnabled: true,
    logoKey: 'awareness',
    supportedBidStrategyGoals: ['Impressions', 'Reach', 'Frequency'],
    content: 'Focuses on maximizing reach and brand visibility, ideal for new markets or product launches.',
  },
  {
    name: 'Traffic',
    value: CampaignObjective.Traffic,
    isEnabled: true,
    logoKey: 'traffic',
    supportedBidStrategyGoals: ['Click', 'CTR', 'Sessions'],
    content: 'Focuses on driving clicks to a site, landing page, or app.',
  },
  {
    name: 'Conversion',
    value: CampaignObjective.Conversions,
    isEnabled: true,
    logoKey: 'conversion',
    supportedBidStrategyGoals: ['Conversions', 'Revenue', 'ROAS'],
    content: 'Focuses on high-value actions like purchases or sign-ups for ROI-driven campaigns.',
  },
  {
    name: 'Engagement',
    value: CampaignObjective.Engagement,
    isEnabled: false,
    logoKey: 'engagement',
    supportedBidStrategyGoals: ['Interactions', 'Dwell time', 'Engagement rate'],
    content: 'Focuses on interactions like likes, shares, comments, and time-on-site for community building.',
  },
  {
    name: 'App Installs',
    value: CampaignObjective.AppInstalls,
    isEnabled: false,
    logoKey: 'app_installs',
    supportedBidStrategyGoals: ['Installs', 'Open Rate', 'In-app events'],
    content: 'Focuses on driving mobile app downloads and installs via app store links.',
  },
  {
    name: 'Video Views',
    value: CampaignObjective.VideoViews,
    isEnabled: false,
    logoKey: 'video_views',
    supportedBidStrategyGoals: ['Views', 'Completion rate', 'VTR'],
    content: 'Focuses on maximizing video completions and view-through rates for video ad types.',
  },
  {
    name: 'Lead Generation',
    value: CampaignObjective.LeadGeneration,
    isEnabled: false,
    logoKey: 'lead_generation',
    supportedBidStrategyGoals: ['Leads', 'Form submits', 'CPL'],
    content: 'Focuses on collecting contact info via native lead forms on social channels.',
  },
];
