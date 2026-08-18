import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useUser from '@/contexts/user-data/user-data.hook';
import { UserRolePermission } from '../constants';

const useFeatureFlag = () => {
  const {
    enableAdItemEstimates,
    enableAPIExpose,
    enableAutofillTargetingFeedback,
    enableAutofillTargetingForAdItem,
    enableAutofillTargetingForCreative,
    enableBulkUploadCampaign,
    enableChatAgent,
    enableCreativeTargeting,
    enableDemographicTargeting,
    enableKeyValuesTargeting,
    enableMediaLibrary,
    enableOnsiteAudience,
    enableReleaseNotes,
    enableSharedWallet,
    enableSharedWalletAtCampaignLevel,
    enableSocialCampaign,
    enableCarterBidderTemplates,
    enableWalletInvoices,
    enableLedger,
    enableBidMultiplier,
    showAdItemsInsights,
    showTargetingPerformance,
    showVideoPerformance,
    showYieldManagementPermission,
    enableAudiex,
    enableOffsiteWallet,
    enableUmm,
    enableMediaPlansEmbedding,
    enableMockCampaignOptimisations,
  } = useConfigs();
  const { isPublisher } = useUser();

  // Helper function to safely get feature flag value
  const getFeatureFlagValue = (flag: UserRolePermission | undefined, defaultValue: boolean = false): boolean => {
    if (!flag) return defaultValue;
    return isPublisher ? flag.showPublisher ?? defaultValue : flag.showAdvertiser ?? defaultValue;
  };

  return {
    enableAdItemEstimates: getFeatureFlagValue(enableAdItemEstimates, false),
    enableAPIExpose: getFeatureFlagValue(enableAPIExpose, false),
    enableSharedWallet: getFeatureFlagValue(enableSharedWallet, true),
    enableSharedWalletAtCampaignLevel: getFeatureFlagValue(enableSharedWalletAtCampaignLevel, true),
    enableBulkUploadCampaign: getFeatureFlagValue(enableBulkUploadCampaign, true),
    enableMediaLibrary: getFeatureFlagValue(enableMediaLibrary, true),
    enableAutofillTargetingForAdItem: getFeatureFlagValue(enableAutofillTargetingForAdItem, true),
    enableAutofillTargetingForCreative: getFeatureFlagValue(enableAutofillTargetingForCreative, true),
    enableAutofillTargetingFeedback: getFeatureFlagValue(enableAutofillTargetingFeedback, true),
    enableCreativeTargeting: getFeatureFlagValue(enableCreativeTargeting, true),
    showVideoPerformance: getFeatureFlagValue(showVideoPerformance, true),
    showAdItemsInsights: getFeatureFlagValue(showAdItemsInsights, true),
    enableDemographicTargeting: getFeatureFlagValue(enableDemographicTargeting, true),
    enableKeyValuesTargeting: getFeatureFlagValue(enableKeyValuesTargeting, true),
    enableReleaseNotes: getFeatureFlagValue(enableReleaseNotes, false),
    enableYieldManagement: getFeatureFlagValue(showYieldManagementPermission, true),
    showTargetingPerformance: getFeatureFlagValue(showTargetingPerformance, true),
    enableChatAgent: getFeatureFlagValue(enableChatAgent, true),
    enableSocialCampaign: getFeatureFlagValue(enableSocialCampaign, false),
    enableOnsiteAudience: getFeatureFlagValue(enableOnsiteAudience, false),
    enableCarterBidderTemplates: getFeatureFlagValue(enableCarterBidderTemplates, false),
    enableWalletInvoices: getFeatureFlagValue(enableWalletInvoices, false),
    enableLedger: getFeatureFlagValue(enableLedger, false),
    enableBidMultiplier: getFeatureFlagValue(enableBidMultiplier, false),
    enableAudiex: getFeatureFlagValue(enableAudiex, false),
    enableOffsiteWallet: getFeatureFlagValue(enableOffsiteWallet, false),
    enableUmm: getFeatureFlagValue(enableUmm, false),
    enableMediaPlansEmbedding: getFeatureFlagValue(enableMediaPlansEmbedding, true),
    enableMockCampaignOptimisations: getFeatureFlagValue(enableMockCampaignOptimisations, false),
  };
};

export default useFeatureFlag;
