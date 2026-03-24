import { useRouter } from 'next/router';
import { useMemo, useState, useEffect } from 'react';
import useSWR from 'swr';
import { carterColors, CarterTabType, Chip, Typography } from 'shyftlabs-dsl';
import { DspChannel, OffsiteStatusType } from 'types';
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
import DetailsPageLayout from '@/layouts/details-page-layout/details-page-layout';
import { budgetDivideByHundred } from '@/common/social.helper';
import SocialChannelProvider from '@/contexts/social-channels/social-channels.provider';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import { showAlert } from '@/redux/actions';
import { IWarningBar } from '@/components/warning-bar/warning-bar.component';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import { LabelToolTip } from '@/components/tooltip';
import SocialCampaignDetailsActions from '../components/social-campaign-details-actions.component';
import LinkedSocialAdItems from '../components/tabs/linked-social-ad-items.component';
import styles from '../styles/social-campaign-details.module.scss';
import SocialSubmitForReview from '../components/social-submit-for-review.component';
import PerformanceTabComponent from '../components/tabs/performance-tab.component';
import { ActivityLogTab } from '../components/tabs/activity-log-tab.component';
import ChannelBreakdownTabComponent from '../components/tabs/channel-breakdown-tab.component';
import LinkedCampaignSocialCreatives from '../components/tabs/linked-social-creatives.component';
import ChannelStatusComponent from '../components/tabs/channel-status.component';

const SocialCampaignDetails: NextPageWithLayout = () => {
  const router = useRouter();
  const socialCampaignId = router.query?.id as string;
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { handleSocialCampaignEdit } = useCampaignNavHelper();
  const { setChatContext } = useChatAgent();
  const [warnings, setWarnings] = useState<Array<IWarningBar>>([]);
  const {
    data,
    isLoading,
    isValidating,
    mutate: getSocialCampaignDetails,
  } = useSWR(
    { key: 'offsite-campaign-details', socialCampaignId },
    () => (socialCampaignId ? socialCampaignService.getUnifiedCampaignById(socialCampaignId) : undefined),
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

  const { activeChannels } = useSocialChannels();

  const { data: configData } = useSWR(
    {
      key: 'config-details',
      channels: data?.data?.getUnifiedCampaign?.dspChannels || [],
    },
    payload =>
      socialCampaignService.findOffsiteCampaignConfig({
        channels: Array.from(new Set(payload.channels?.map(adAccount => adAccount?.code as string) || [])),
        requestedFields: ['ad_type'],
      }),
  );

  const campaign = data?.data?.getUnifiedCampaign;
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const isLoadingCampaign = isLoading || isValidating;


  useEffect(() => {
    if (!campaign || !campaign?.dspChannels || campaign?.dspChannels?.length === 0) {
      return;
    }

    const inactiveChannelIds = campaign?.dspChannels
      .filter(channel => !activeChannels.some(activeChannel => activeChannel.channelCode === channel?.code))
      .map(channel => channel?.id);

    const hasInactiveChannels = inactiveChannelIds.length > 0;

    if (hasInactiveChannels) {
      const inactiveWarning = {
        label:
          'This campaign is using one or more channels that are currently paused. Please check your DSP channel connections.',
        variant: 'error' as const,
      };

      setWarnings(prevWarnings => {
        const hasWarning = prevWarnings.some(w => w.label === inactiveWarning.label);
        if (hasWarning) {
          return prevWarnings;
        }
        return [...prevWarnings, inactiveWarning];
      });
    }
  }, [campaign, campaign?.dspChannels, activeChannels]);

  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState<boolean>(false);
  const [filteringDSPChannelCode, setFilteringDSPChannelCode] = useState<string | undefined>(undefined);

  const handleSubmitModalClose = () => {
    setIsSubmitModalVisible(false);
  };

  const tabs: CarterTabType[] = [
    {
      title: 'Ad Items',
      component: LinkedSocialAdItems,
      additionalData: {
        campaign,
        configData,
        getSocialCampaignDetails,
        filteringDSPChannelCode,
      },
    },
    {
      title: 'Channel Status',
      component: ChannelStatusComponent,
      additionalData: {
        campaign,
        campaignId: socialCampaignId,
        configData,
        filteringDSPChannelCode,
      },
    },
    ...(campaign?.status !== OffsiteStatusType.Inactive && campaign?.status !== OffsiteStatusType.Completed
      ? [
          {
            title: 'Needs Attention',
            component: ChannelBreakdownTabComponent,
            iconProps:
              (data?.data?.getUnifiedCampaign?.errors?.length ?? 0) > 0
                ? {
                    icon: <OctagonAlertIcon color={carterColors['red-500']} size={16} />,
                    verticalAlign: 'top',
                    horizontalAlign: 'right',
                  }
                : undefined,
            additionalData: {
              campaignId: campaign?.id ?? '',
              getSocialCampaignDetails,
            },
          } as CarterTabType,
        ]
      : []),
    {
      title: 'Creatives',
      component: LinkedCampaignSocialCreatives,
      additionalData: {
        campaignId: socialCampaignId,
        configData,
        filteringDSPChannelCode,
      },
    },
    {
      title: 'Performance',
      component: PerformanceTabComponent,
      additionalData: {
        campaignId: socialCampaignId,
        socialCampaignId,
        filteringDSPChannelCode,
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
          date={campaign?.startDate}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          hideTime
          dateStyle={{
            variant: 'body-semibold',
            color: carterColors['text-900'],
          }}
        />
      ),
    },
    {
      key: 'end_date',
      label: 'End Date',
      value: (
        <DateTime
          date={campaign?.endDate}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          hideTime
          roundOff
          dateStyle={{
            variant: 'body-semibold',
            color: carterColors['text-900'],
          }}
        />
      ),
    },
    {
      key: 'created_by',
      label: 'Created By',
      value: (
        <Typography variant="body-semibold" color={carterColors['text-900']}>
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
          hideTime
          dateStyle={{
            variant: 'body-semibold',
            color: carterColors['text-900'],
          }}
        />
      ),
    },
  ];

  const handleSubmitForMediaPlan = () => {
    setIsSubmitModalVisible(true);
  };

  const handleAddNewAdItem = () => {
    if (!activeChannels.length) {
      showAlert({
        title: 'No Active Social Integrations Found. Please Activate a Channel to Create an Ad Item',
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

  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoadingCampaign}
        title={
          <div className={styles.page_title}>
            <Chip disabled label={campaign?.id} />
            <Typography variant="body-large-semibold" trimLength={30}>
              {campaign?.name}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'Offsite Campaigns', url: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE },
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
              />
            );
          }
          return null;
        }}
      />
      <DetailsPageLayout
        fieldsData={fieldsData}
        tabs={tabs}
        budgetTitle="Campaign Budget"
        budget={{
          adSpent: budgetDivideByHundred(campaign?.spend),
          totalBudget: budgetDivideByHundred(campaign?.totalBudget),
        }}
        currentTab={currentTab}
        warnings={warnings}
        handleTabChange={handleTabChange}
        onCloseWarning={(index: number) => {
          const updatedWarnings = [...warnings];
          updatedWarnings.splice(index, 1);
          setWarnings(updatedWarnings);
        }}
        channels={campaign?.dspChannels as DspChannel[]}
        onFilterSelection={(dspCode?: string) => {
          setFilteringDSPChannelCode(dspCode);
        }}
        selectedChannelCode={filteringDSPChannelCode}
      />

      <Dialog maxWidth="md" fullWidth open={isSubmitModalVisible} onClose={handleSubmitModalClose}>
        <SocialSubmitForReview campaign={campaign as any} onCloseClick={handleSubmitModalClose} />
      </Dialog>
    </div>
  );
};

SocialCampaignDetails.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Social Campaign Details' }}>
      <CampaignWarningProvider>
        <SocialChannelProvider>{page}</SocialChannelProvider>
      </CampaignWarningProvider>
    </InternalLayout>
  );
};

export default SocialCampaignDetails;
