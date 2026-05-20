export type MediaPlanVersionIdObject = {
  versionString: string;
  mediaPlan: {
    id: string;
    name: string;
    version: string;
    createdAt: string;
    status?: string | null | undefined;
  };
};

export type TransformedVersionGroupsType = {
  majorVersion: number;
  versions:
    | {
        versionString: string;
        mediaPlan: {
          id: string;
          name: string;
          version: string;
          createdAt: string;
          status: string | null | undefined;
        };
      }[]
    | undefined;
};

export interface BudgetSummary {
  totalBudget: number;
  dspCampaigns: number;
  adItems: number;
  creatives: number;
  durationDays: number;
  readyScore: number;
}

export interface PrePublishCheck {
  id: string;
  title: string;
  description: string;
  status: 'passed' | 'warning' | 'error';
}

export interface ChannelBudgetAllocation {
  channelCode: string;
  channelName: string;
  channelColor: string;
  minBudget: number;
  currentBudget: number;
  percentage: number;
}
