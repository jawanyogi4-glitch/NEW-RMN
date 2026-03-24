import { SOCIAL_CAMPAIGNS_ROUTES } from '@/common/routes';

export interface OffsiteSubStep {
  key: string;
  title: string;
  validated?: boolean;
  disabled?: boolean;
}

export interface OffsiteStep {
  key: string;
  title: string;
  subSteps?: OffsiteSubStep[];
  activeSubStep?: number;
}

export interface OffsiteStepsConfig {
  steps: OffsiteStep[];
  activeStep: number;
}

export const OffsiteStepsConfigInitialValue = (
  currentRoute?: string,
  extraConfig?: {
    campaignId?: string;
    adItemId?: string;
    creativeId?: string;
    step?: string;
  },
): OffsiteStepsConfig => {
  const isNonEmpty = (value?: string): boolean => !!value && value.length > 0;

  const isCompletedCampaign = isNonEmpty(extraConfig?.campaignId);
  const isCompletedAdItem = isCompletedCampaign && isNonEmpty(extraConfig?.adItemId);
  const isCompletedCreative = isCompletedAdItem && isNonEmpty(extraConfig?.creativeId);
  const isEditCampaign = currentRoute?.includes(SOCIAL_CAMPAIGNS_ROUTES.SUB_ROUTES.CAMPAIGN.EDIT);
  const isEditAdItem = currentRoute?.includes(SOCIAL_CAMPAIGNS_ROUTES.SUB_ROUTES.AD_ITEM.EDIT);
  const isEditCreative = currentRoute?.includes(SOCIAL_CAMPAIGNS_ROUTES.SUB_ROUTES.CREATIVE.EDIT);
  const isJourneyMode = extraConfig?.step !== undefined;

  const config = {
    activeStep: currentRoute?.includes('/creative') ? 2 : currentRoute?.includes('/ad-item') ? 1 : 0,
    steps: [
      {
        key: 'campaign',
        title: 'Campaign',
        subSteps: [
          {
            key: 'campaign-name',
            title: 'Getting Started',
            validated: isEditCampaign || isCompletedCreative || isCompletedAdItem || isCompletedCampaign,
            disabled: !isJourneyMode && (isEditAdItem || isEditCreative),
          },
        ],
      },
      {
        key: 'ad-item',
        title: 'Ad Item',
        activeSubStep: 0,
        subSteps: [
          {
            key: 'details',
            title: 'Ad Item Setup',
            validated: isEditAdItem || isCompletedCreative || isCompletedAdItem,
            disabled: !isJourneyMode && (isEditCreative || isEditCampaign),
          },
          {
            key: 'budget',
            title: 'Budget & Bidding',
            validated: isEditAdItem || isCompletedCreative || isCompletedAdItem,
            disabled: !isJourneyMode && (isEditCreative || isEditCampaign),
          },
          {
            key: 'targeting',
            title: 'Targeting Setup',
            validated: isEditAdItem || isCompletedCreative || isCompletedAdItem,
            disabled: !isJourneyMode && (isEditCreative || isEditCampaign),
          },
          {
            key: 'placement',
            title: 'Placement and Inventory',
            validated: isEditAdItem || isCompletedCreative || isCompletedAdItem,
            disabled: !isJourneyMode && (isEditCreative || isEditCampaign),
          },
        ],
      },
      {
        key: 'creative',
        title: 'Creative',
        subSteps: [
          {
            key: 'creative-details',
            title: 'Creative & Messaging',
            validated: isEditCreative || isCompletedCreative,
            disabled: !isJourneyMode && (isEditAdItem || isEditCampaign),
          },
        ],
      },
    ],
  };

  return config;
};
