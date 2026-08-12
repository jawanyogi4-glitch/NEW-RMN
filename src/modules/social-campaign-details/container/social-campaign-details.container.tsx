import { useRouter } from 'next/router';
import { useMemo, useState, useEffect, useCallback, type ComponentType, type ReactNode } from 'react';
import useSWR from 'swr';
import { carterColors, Chip, Typography } from 'carter-dsl';
import {
  EnumUnifiedCampaignScenario,
  MediaPlanRequestInput,
  OffsiteStatusType,
  StatusType,
  UnifiedAdItemMappingInput,
  UnifiedCampaign,
  UnifiedCampaignScenario,
  UnifiedPendingChange,
} from 'types';
import { OctagonAlertIcon } from 'lucide-react';
import { Dialog } from '@/lib/material-ui';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { useCampaignNavHelper } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import DetailsPageOverview from '@/layouts/details-page-layout/details-page-overview.component';
import DetailsPageTabs from '@/layouts/details-page-layout/details-page-tabs.component';
import { budgetDivideByHundred } from '@/common/social.helper';
import SocialChannelProvider from '@/contexts/social-channels/social-channels.provider';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import { showAlert } from '@/redux/actions';
import { IWarningBar } from '@/components/warning-bar/warning-bar.component';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import { LabelToolTip } from '@/components/tooltip';
import UnifiedDashboardService from '@/services/unified-dashboard/unified-dashboard.service';
import TargetingPerformanceTabCommonComponent from '@/layouts/details-page-layout/targeting-performance-tab-common.component';
import PerformanceTabCommonComponent from '@/layouts/details-page-layout/performance-tab-common.component';
import DSPChannelsCatalogProvider from '@/contexts/dsp-channels-catalog/dsp-channels-catalog.provider';
import SuggestedActionsSection from '@/components/suggested-actions-section/suggested-actions-section.component';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import SocialCampaignDetailsActions from '../components/social-campaign-details-actions.component';
import styles from '../styles/social-campaign-details.module.scss';
import SocialSubmitForReview from '../components/social-submit-for-review.component';
import RepublishMediaPlanConfirmDialog from '../components/republish-media-plan-confirm-dialog.component';
import RepublishPendingChangesModal from '../components/republish-pending-changes-modal.component';
import { RepublishStep } from '../helpers/republish-wizard.types';
import { ActivityLogTab } from '../components/tabs/activity-log-tab.component';
import ChannelStatusComponent from '../components/tabs/channel-status.component';
import OptimizationTabComponent from '../components/tabs/optimization-tab/optimization-tab.component';
import UnifiedAdItemList from '../components/tabs/unified-ad-item-list/unified-ad-item-list.component';

type SocialCampaignDetailsTab = {
  title: string;
  component: ComponentType<any>;
  additionalData?: Record<string, unknown>;
  iconProps?: {
    icon: ReactNode;
    verticalAlign?: string;
    horizontalAlign?: string;
  };
};

const SocialCampaignDetails: NextPageWithLayout = () => {
  const router = useRouter();
  const socialCampaignId = router.query?.id as string;
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const socialDashboardService = useMemo(() => new UnifiedDashboardService(), []);
  const { handleSocialCampaignEdit, handleSocialCampaignStatusUpdate } = useCampaignNavHelper();
  const { setChatContext } = useChatAgent();
  const [warnings, setWarnings] = useState<Array<IWarningBar>>([]);
  const {
    data,
    isLoading,
    isValidating,
    mutate: getSocialCampaignDetails,
  } = useSWR(
    { key: 'offsite-campaign-details', socialCampaignId },
    () =>
      socialCampaignId ? socialCampaignService.getUnifiedCampaignById(socialCampaignId, { silent: true }) : undefined,
    {
      onSuccess: response => {
        const campaignErrors = response?.data?.getUnifiedCampaign?.errors;
        const campaignStatus = response?.data?.getUnifiedCampaign?.status;
        if (!campaignErrors?.length) {
          if (campaignStatus === OffsiteStatusType.Active) {
            setWarnings([
              {
                label: 'Your media Plan is activated successfully',
                variant: 'info',
              },
            ]);
          }
        } else {
          setWarnings(campaignErrors?.map(item => ({ label: item, variant: 'error' })) || []);
        }
        setChatContext({
          id: response?.data?.getUnifiedCampaign?.id ?? '',
          name: response?.data?.getUnifiedCampaign?.name ?? '',
          type: AgentContextType.CAMPAIGN,
        });
      },
    },
  );

  const campaign = data?.data?.getUnifiedCampaign as UnifiedCampaign;

  const suggestedActionScenarios = useMemo(() => {
    const backendScenarios = campaign?.scenarios ?? [];
    const hasPausedScenario = backendScenarios.some(
      scenario => scenario?.scenario === EnumUnifiedCampaignScenario.CampaignPausedMidFlight,
    );

    if (campaign?.status === StatusType.Paused && !hasPausedScenario) {
      return [
        ...backendScenarios,
        {
          scenario: EnumUnifiedCampaignScenario.CampaignPausedMidFlight,
          message:
            'This campaign is currently paused and not delivering. Resume it to continue reaching your audience.',
          cta: 'Resume Campaign',
        } as UnifiedCampaignScenario,
      ];
    }

    return backendScenarios;
  }, [campaign?.scenarios, campaign?.status]);

  const { data: crossPlatformChannelPerformance } = useSWR(
    { key: 'social-dashboard-cross-channel', socialCampaignId },
    payload =>
      socialDashboardService.CrossPlatformChannelPerformance(
        {
          campaignIds: [payload.socialCampaignId],
        },
        { silent: true },
      ),
  );

  const budgetData = crossPlatformChannelPerformance?.find(item => item?.name === 'BUDGET')?.metrics || {};
  const spendData = crossPlatformChannelPerformance?.find(item => item?.name === 'SPEND')?.metrics || {};
  const channels = Object.keys(budgetData);

  // Create Channel Budget Card data based on the channels and their corresponding budget and spend data
  const channelBudgets = channels.map((channel, index) => {
    const dspChannel = campaign?.dspChannels?.find(c => c?.code === channel);
    return {
      id: `${channel}-${index}`,
      title: channel,
      totalBudget: budgetData[channel] || 0,
      adSpent: spendData[channel] || 0,
      logoUrl: dspChannel?.logoUrl,
    };
  });

  const { activeChannels, isLoading: isLoadingChannels } = useSocialChannels();

  const { data: configData } = useSWR(
    {
      key: 'config-details',
      channels: data?.data?.getUnifiedCampaign?.dspChannels || [],
    },
    payload =>
      socialCampaignService.findOffsiteCampaignConfig(
        {
          channels: Array.from(new Set(payload.channels?.map(adAccount => adAccount?.code as string) || [])),
          requestedFields: ['ad_type'],
          sort: '+rank',
        },
        { silent: true },
      ),
  );

  const { currentTab, handleTabChange } = useTabChangeHelper();
  const isLoadingCampaign = isLoading || isValidating;

  useEffect(() => {
    if (!campaign || !campaign?.dspChannels || campaign?.dspChannels?.length === 0) {
      return;
    }
    if (isLoadingChannels) return;

    const inactiveChannelIds = campaign?.dspChannels
      .filter(channel => !activeChannels.some(activeChannel => activeChannel.channelCode === channel?.code))
      .map(channel => channel?.id);

    const hasInactiveChannels = inactiveChannelIds.length > 0;

    const inactiveWarning = {
      label:
        'This campaign is using one or more channels that are currently paused. Please check your DSP channel connections.',
      variant: 'error' as const,
    };

    setWarnings(prevWarnings => {
      const filtered = prevWarnings.filter(w => w.label !== inactiveWarning.label);
      return hasInactiveChannels ? [...filtered, inactiveWarning] : filtered;
    });
  }, [campaign, campaign?.dspChannels, activeChannels, isLoadingChannels]);

  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState<boolean>(false);
  const [submitMode, setSubmitMode] = useState<'create' | 'republish'>('create');
  const [republishStep, setRepublishStep] = useState<RepublishStep>('idle');
  const [republishUnifiedAdItemList, setRepublishUnifiedAdItemList] = useState<UnifiedAdItemMappingInput[]>([]);
  const [isCreatingMediaPlan, setIsCreatingMediaPlan] = useState(false);

  const mediaPlanService = useMemo(() => new UnifiedMediaPlanService(), []);

  const { data: pendingChangesData } = useSWR(
    republishStep !== 'idle' && campaign?.id
      ? { key: 'unified-pending-changes', unifiedCampaignId: campaign.id }
      : null,
    payload => mediaPlanService.getUnifiedPendingChanges({ unifiedCampaignId: payload.unifiedCampaignId }, { silent: true }),
  );

  const resetRepublishWizard = useCallback(() => {
    setRepublishStep('idle');
    setSubmitMode('create');
    setRepublishUnifiedAdItemList([]);
    setIsCreatingMediaPlan(false);
  }, []);

  const handleSubmitModalClose = () => {
    setIsSubmitModalVisible(false);
    if (submitMode === 'republish') {
      resetRepublishWizard();
    }
  };
  const tabs: SocialCampaignDetailsTab[] = [
    {
      title: 'Performance',
      component: PerformanceTabCommonComponent,
      additionalData: {
        campaignAdItemID: socialCampaignId,
        campaignAdItemStartDate: campaign?.derivedStartDate,
        campaignAdItem: campaign,
        activeFlow: 'Campaign',
      },
    },
    {
      title: 'Targeting Performance',
      component: TargetingPerformanceTabCommonComponent,
      additionalData: {
        campaignAdItemID: socialCampaignId,
        campaignAdItem: campaign,
        activeFlow: 'Campaign',
      },
    },
    {
      title: 'Uni. Ad Items',
      component: UnifiedAdItemList,
      additionalData: {
        campaign,
        configData,
        getSocialCampaignDetails,
      },
    },
    {
      title: 'Channel Status',
      component: ChannelStatusComponent,
      iconProps:
        (data?.data?.getUnifiedCampaign?.errors?.length ?? 0) > 0
          ? {
              icon: <OctagonAlertIcon color={carterColors['red-500']} size={16} />,
              verticalAlign: 'top',
              horizontalAlign: 'right',
            }
          : undefined,
      additionalData: {
        campaign,
        campaignId: socialCampaignId,
        configData,
      },
    },
    {
      title: 'Optimisations',
      component: OptimizationTabComponent,
      additionalData: {
        campaign,
        campaignStartDate: campaign?.derivedStartDate,
        campaignEndDate: campaign?.derivedEndDate,
      },
    },
    {
      title: 'Activity Log',
      component: ActivityLogTab,
      additionalData: {
        campaign,
      },
    },
  ];

  const fieldsData = [
    {
      key: 'status',
      label: 'Status',
      value: getStatusChipForSocialCampaign(campaign),
    },
    {
      key: 'advertiser',
      label: 'Advertiser',
      value: (
        <LabelToolTip label={campaign?.brandName ?? '--'} trimLength={28} labelClassName={styles.shortened_name} />
      ),
    },
    {
      key: 'start_date',
      label: 'Start Date',
      value: (
        <DateTime
          date={campaign?.derivedStartDate}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          dateStyle={{
            variant: 'body-strong',
            color: carterColors['text-primary'],
          }}
        />
      ),
    },
    {
      key: 'end_date',
      label: 'End Date',
      value: (
        <DateTime
          date={campaign?.derivedEndDate}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          roundOff
          dateStyle={{
            variant: 'body-strong',
            color: carterColors['text-primary'],
          }}
        />
      ),
    },
    {
      key: 'created_by',
      label: 'Created By',
      value: (
        <Typography variant="body-strong" color={carterColors['text-primary']}>
          {campaign?.ownerName}
        </Typography>
      ),
    },
    {
      key: 'created_on',
      label: 'Created On',
      value: (
        <DateTime
          date={campaign?.createdAt}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          dateStyle={{
            variant: 'body-strong',
            color: carterColors['text-primary'],
          }}
        />
      ),
    },
  ];

  const handleSubmitForMediaPlan = () => {
    setSubmitMode('create');
    setRepublishStep('idle');
    setIsSubmitModalVisible(true);
  };

  const handleRePublishMediaPlan = () => {
    setSubmitMode('republish');
    setRepublishStep('confirm');
  };

  const handleRepublishConfirmContinue = () => {
    setRepublishStep('entitySelect');
    setIsSubmitModalVisible(true);
  };

  const handleRepublishConfirmCancel = () => {
    resetRepublishWizard();
  };

  const createRepublishMediaPlan = async (unifiedAdItemList: UnifiedAdItemMappingInput[], appliedUnifiedChangeIds: string[]) => {
    setIsCreatingMediaPlan(true);
    try {
      const mediaPlanPayload: MediaPlanRequestInput = {
        unifiedCampaignId: campaign?.id,
        unifiedAdItemList,
        appliedUnifiedChangeIds: appliedUnifiedChangeIds.length ? appliedUnifiedChangeIds : undefined,
      };
      const response = await mediaPlanService.createMediaPlan({ request: mediaPlanPayload });
      if (response?.createMediaPlan?.mediaPlan?.id) {
        showAlert({
          title: 'Media Plan Created Successfully',
          variant: 'success',
        });
        resetRepublishWizard();
        setIsSubmitModalVisible(false);
        router.push({
          pathname: ROUTES.SOCIAL_CAMPAIGNS.PUBLISH_CAMPAIGN,
          query: { id: response.createMediaPlan.mediaPlan.id, unifiedCampaignId: campaign?.id },
        });
        return;
      }
      showAlert({
        title: 'Failed to create media plan. Please try again.',
        variant: 'danger',
      });
    } catch {
      showAlert({
        title: 'Failed to create media plan. Please try again.',
        variant: 'danger',
      });
    } finally {
      setIsCreatingMediaPlan(false);
    }
  };

  const handleRepublishEntityNext = ({ unifiedAdItemList }: { unifiedAdItemList: UnifiedAdItemMappingInput[] }) => {
    setRepublishUnifiedAdItemList(unifiedAdItemList);
    const pendingChanges = pendingChangesData ?? [];

    if (pendingChanges.length === 0) {
      setRepublishStep('creating');
      createRepublishMediaPlan(unifiedAdItemList, []);
      return;
    }

    setIsSubmitModalVisible(false);
    setRepublishStep('pendingChanges');
  };

  const handleRepublishPendingChangesNext = (selectedChangeIds: string[]) => {
    setRepublishStep('creating');
    createRepublishMediaPlan(republishUnifiedAdItemList, selectedChangeIds);
  };

  const handleRepublishPendingChangesCancel = () => {
    setRepublishStep('entitySelect');
    setIsSubmitModalVisible(true);
  };

  const handleAddNewAdItem = () => {
    if (!activeChannels.length) {
      showAlert({
        title: 'No Active Unified Integrations Found. Please Activate a Channel to Create an Ad Item',
        variant: 'warning',
        autoCloseDuration: 5000,
      });
      return;
    }
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
      query: { campaignId: campaign?.id },
    });
  };

  const handleEditCampaign = () => handleSocialCampaignEdit(campaign);

  const handleResumeCampaign = () => {
    if (campaign) {
      handleSocialCampaignStatusUpdate(campaign, getSocialCampaignDetails);
    }
  };

  const handleEditExistingMediaPlan = () => {
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.PUBLISH_CAMPAIGN,
      query: { id: campaign?.internalMediaPlanId, unifiedCampaignId: campaign?.id },
    });
  };

  const handleViewChannelStatus = () => handleTabChange('channel status');

  const getCampaignScenarioCtaHandler = (scenario?: EnumUnifiedCampaignScenario | null) => {
    switch (scenario) {
      case EnumUnifiedCampaignScenario.BudgetFullySpent:
      case EnumUnifiedCampaignScenario.EndDateApproaching:
        return handleEditCampaign;
      case EnumUnifiedCampaignScenario.CampaignPausedMidFlight:
        return handleResumeCampaign;
      case EnumUnifiedCampaignScenario.ChannelSpendCapHit:
      case EnumUnifiedCampaignScenario.MediaPlanPublishPending:
        return handleEditExistingMediaPlan;
      case EnumUnifiedCampaignScenario.UnpublishedMediaPlanChanges:
        return campaign?.internalMediaPlanId ? handleRePublishMediaPlan : handleSubmitForMediaPlan;
      case EnumUnifiedCampaignScenario.FailedOnSomeChannels:
        return handleViewChannelStatus;
      case EnumUnifiedCampaignScenario.NoAdItems:
        return handleAddNewAdItem;
      case EnumUnifiedCampaignScenario.NoMediaPlan:
        return handleSubmitForMediaPlan;
      default:
        return undefined;
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoadingCampaign}
        title={
          <div className={styles.page_title}>
            <Chip label={campaign?.id} intent="inactive" />
            <Typography variant="body-strong" length={30}>
              {campaign?.name}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'Unified Campaigns', url: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE },
          { label: campaign?.name ?? '' },
        ]}
        ActionComponent={() => {
          if (campaign?.brandName) {
            return (
              <SocialCampaignDetailsActions
                campaign={campaign}
                handleEdit={() => handleSocialCampaignEdit(campaign)}
                handleAddNewAdItem={handleAddNewAdItem}
                handleSubmitForMediaPlan={handleSubmitForMediaPlan}
                onRePublishMediaPlan={handleRePublishMediaPlan}
              />
            );
          }
          return null;
        }}
      />
      <DetailsPageOverview
        isLoadingDetails={isLoadingCampaign}
        fieldsData={fieldsData}
        channelBudgets={channelBudgets}
        campaignAdItemStartDate={campaign?.derivedStartDate ?? undefined}
        budget={{
          adSpent: budgetDivideByHundred(Number(campaign?.totalSpend ?? 0)),
          totalBudget: budgetDivideByHundred(Number(campaign?.totalBudget ?? campaign?.campaignAllottedBudget ?? 0)),
        }}
        warnings={warnings}
        onCloseWarning={(index: number) => {
          const updatedWarnings = [...warnings];
          updatedWarnings.splice(index, 1);
          setWarnings(updatedWarnings);
        }}
      />
      {!!suggestedActionScenarios.length && (
        <div className={styles.suggested_actions_container}>
          <SuggestedActionsSection scenarios={suggestedActionScenarios} getCtaHandler={getCampaignScenarioCtaHandler} />
        </div>
      )}
      <DetailsPageTabs
        tabs={tabs as React.ComponentProps<typeof DetailsPageTabs>['tabs']}
        currentTab={currentTab}
        handleTabChange={handleTabChange}
      />

      <Dialog maxWidth="md" fullWidth open={isSubmitModalVisible} onClose={handleSubmitModalClose}>
        <SocialSubmitForReview
          campaign={campaign!}
          onCloseClick={handleSubmitModalClose}
          isOpen={isSubmitModalVisible}
          mode={submitMode}
          onRepublishNext={handleRepublishEntityNext}
          isSubmitting={isCreatingMediaPlan}
        />
      </Dialog>

      <RepublishMediaPlanConfirmDialog
        open={republishStep === 'confirm'}
        onCancel={handleRepublishConfirmCancel}
        onContinue={handleRepublishConfirmContinue}
      />

      <RepublishPendingChangesModal
        open={republishStep === 'pendingChanges'}
        pendingChanges={(pendingChangesData ?? []) as UnifiedPendingChange[]}
        dspChannels={campaign?.dspChannels ?? undefined}
        onCancel={handleRepublishPendingChangesCancel}
        onNext={handleRepublishPendingChangesNext}
        isSubmitting={isCreatingMediaPlan}
      />
    </div>
  );
};

SocialCampaignDetails.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Unified Campaign Details' }}>
      <CampaignWarningProvider>
        <SocialChannelProvider>
          <DSPChannelsCatalogProvider>{page}</DSPChannelsCatalogProvider>
        </SocialChannelProvider>
      </CampaignWarningProvider>
    </InternalLayout>
  );
};

export default SocialCampaignDetails;
