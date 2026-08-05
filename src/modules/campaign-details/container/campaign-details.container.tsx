import { useRouter } from 'next/router';
import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { carterColors, CarterTabs, CarterTabType, StatusChip, Typography } from 'shyftlabs-dsl';
import { EnumCtaScenario, EnumEntityType, StatusType } from 'types';
import isEmpty from 'lodash/isEmpty';
import PageHeader from '@/components/page-header/page-header.component';
import { LabelToolTip } from '@/components/tooltip';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import CampaignService from '@/services/campaign/campaign.service';
import { NextPageWithLayout } from '@/types/common';
import ROUTES from '@/common/routes';
import { CAMPAIGN_WARNING_TITLES, useCampaignNavHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { DATE_FORMAT, NUMERIC_ROUNDING_FIVE_TOOLTIP, NUMERIC_ROUNDING_TWO_TOOLTIP } from '@/common/constants';
import { convertToTitleCase, numericHelper } from '@/common/helpers';
import { Dialog, Skeleton } from '@/lib/material-ui';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import SuggestedActionsSection from '@/components/suggested-actions-section/suggested-actions-section.component';
import useCtaScenarios from '@/common/hooks/cta-scenarios.hook';
import { getCampaignCtaHandler as getCampaignCtaHandlerFromMap } from '@/modules/campaign-details/helper/campaign-cta.helper';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useCampaignWarning from '@/contexts/campaign-warning/campaign-warning.hook';
import FieldItem from '@/components/field-item/field-item.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import useNotificationCount from '@/contexts/notification/notification.hook';
import useApprovalRequestCount from '@/contexts/approval-request/approval-request.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import SubmitForReview from '@/modules/campaigns/submodule/submit-for-review/container/submit-for-review.container';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import CampaignDetailsActions from '../component/campaign-details-actions.component';
import styles from '../styles/campaign-details.module.scss';
import LinkedAdItems from '../component/tabs/linked-ad-items/linked-ad-items.component';
import LinkedCreatives from '../component/tabs/linked-creatives/linked-creatives.component';
import { ActivityLog } from '../component/tabs/activity-log/activity-log.component';
import SharedWalletTab from '../component/tabs/shared-wallet/shared-wallet.component';

const CampaignDetails: NextPageWithLayout = () => {
  const router = useRouter();
  const { isPublisher } = useUser();
  const { setChatContext } = useChatAgent();
  const { showConfirmationDialog } = useCampaignWarning();
  const { handleCampaignEdit, handleCampaignStatusUpdate } = useCampaignNavHelper();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const { refetchNotificationCount } = useNotificationCount();
  const { refetchRequestCount } = useApprovalRequestCount();
  const { enableSharedWalletAtCampaignLevel } = useFeatureFlag();

  const campaignId = router.query?.id as string;
  const campaignService = useMemo(() => new CampaignService(), []);

  const [isDraftBarVisible, setIsDraftBarVisible] = useState<boolean>(true);
  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState<boolean>(false);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getCampaignDetails,
  } = useSWR(
    { key: 'campaigns', campaignId },
    () => (campaignId ? campaignService.getCampaignById(campaignId, { silent: true }) : undefined),
    {
      onSuccess: response => {
        setChatContext({
          id: response?.data?.campaignById?.id ?? '',
          name: response?.data?.campaignById?.name ?? '',
          type: AgentContextType.CAMPAIGN,
        });
      },
    },
  );

  const campaign = data?.data?.campaignById;
  const isLoadingCampaign = isLoading || isValidating;

  const { scenarios: ctaScenarios, refetchScenarios } = useCtaScenarios(EnumEntityType.Campaign, campaignId);

  const refetchCampaignDetails = () => {
    getCampaignDetails();
    refetchScenarios();
  };

  const getCampaignCtaHandler = (scenario?: EnumCtaScenario | null) =>
    getCampaignCtaHandlerFromMap(scenario, {
      onAddAdItem: () => router.push({ pathname: ROUTES.AD_ITEM.ADD, query: { campaignId } }),
      onResumeCampaign: campaign ? () => handleCampaignStatusUpdate(campaign, refetchCampaignDetails) : undefined,
      onEditCampaign: () => handleCampaignEdit(campaign),
      onSubmitForApproval: handleSubmitForApprovalModalShow,
    });

  const handleSubmitForApprovalModalShow = () => {
    if (campaign?.isSubmittedForApproval || campaign?.isSubmittedForActiveUnderReviewApproval) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.RESUBMIT_REQUEST,
        confirmHandler: () => {
          setIsSubmitModalVisible(true);
        },
      });
    } else {
      setIsSubmitModalVisible(true);
    }
  };

  useEffect(() => {
    if (!campaign || router.query.submitForApproval !== 'true') {
      return;
    }

    handleSubmitForApprovalModalShow();

    const { submitForApproval: _submitForApproval, ...restQuery } = router.query;
    router.replace({ pathname: router.pathname, query: restQuery }, undefined, { shallow: true });
  }, [campaign?.id, router.query.submitForApproval]);

  const handleSubmitModalClose = () => {
    setIsSubmitModalVisible(false);
  };

  const handleCampaignRequestSubmit = () => {
    handleSubmitModalClose();
    if (isPublisher) {
      refetchRequestCount();
    }
    refetchNotificationCount();
    refetchCampaignDetails();
  };

  const tabs: CarterTabType[] = [
    {
      title: 'Linked Ad Items',
      component: LinkedAdItems,
      additionalData: {
        campaign,
        getCampaignDetails: refetchCampaignDetails,
      },
    },
    {
      title: 'Linked Creatives',
      component: LinkedCreatives,
      additionalData: {
        campaign,
        getCampaignDetails: refetchCampaignDetails,
      },
    },
    {
      title: 'Activity Log',
      component: ActivityLog,
      additionalData: {
        campaign,
      },
    },
  ];

  if (enableSharedWalletAtCampaignLevel) {
    tabs.push({
      title: 'Shared Wallet',
      component: SharedWalletTab,
      additionalData: {
        campaign,
        refetchCampaignDetails: refetchCampaignDetails,
      },
    });
  }

  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoadingCampaign}
        title={<LabelToolTip label={campaign?.name as string} />}
        breadcrumbs={[{ label: 'Campaigns', url: ROUTES.CAMPAIGN.BASE }, { label: campaign?.name ?? '' }]}
        ActionComponent={() => (
          <CampaignDetailsActions
            campaign={campaign}
            handleEdit={() => handleCampaignEdit(campaign)}
            handleAddNewAdItem={() => router.push({ pathname: ROUTES.AD_ITEM.ADD, query: { campaignId } })}
            handleSubmitForApproval={handleSubmitForApprovalModalShow}
          />
        )}
      />
      <div className={styles.body_container}>
        {isLoadingCampaign ? (
          <>
            <Skeleton height={100} variant="rectangular" />
            <Skeleton height={100} variant="rectangular" />
          </>
        ) : (
          <>
            <div className={styles.info_section}>
              <div className={styles.info_items}>
                <FieldItem label="Campaign Id" value={campaign?.id} />
                <FieldItem
                  label="Status"
                  value={<StatusChip label={campaign?.status as StatusType} isLive={!!campaign?.isLive} />}
                />
                <FieldItem label="Advertiser" value={campaign?.advertiserName} />
                <FieldItem
                  label="Start Date"
                  value={
                    <DateTime
                      date={campaign?.startDate}
                      hideTime
                      dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                      dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
                    />
                  }
                />
                <FieldItem
                  label="End Date"
                  value={
                    <DateTime
                      date={campaign?.endDate}
                      roundOff
                      hideTime
                      dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                      dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
                    />
                  }
                />
                <FieldItem label="Created By" value={campaign?.owner} />
                <FieldItem label="Creator Role" value={convertToTitleCase(campaign?.ownerRoleType ?? '')} />
                <FieldItem
                  label="Created On"
                  value={
                    <DateTime
                      date={campaign?.createdAt}
                      hideTime
                      dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                      dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
                    />
                  }
                />
              </div>
              <div className={styles.budget_wrapper}>
                <FieldItem
                  label="Budget"
                  className={styles.budget_background}
                  value={<NumericHelper value={campaign?.totalBudget} config={{ trimTo: 5 }} showTooltip />}
                />
              </div>
            </div>
            <div className={styles.performance_section}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Performance
              </Typography>
              <div className={styles.performance_items}>
                <FieldItem
                  label="Ad Revenue"
                  className={styles.performance_item}
                  tooltip={NUMERIC_ROUNDING_FIVE_TOOLTIP}
                  value={<NumericHelper value={campaign?.revenue} config={{ trimTo: 5 }} showTooltip />}
                />
                <FieldItem
                  label="Overall Ad Spend"
                  className={styles.performance_item}
                  tooltip={NUMERIC_ROUNDING_FIVE_TOOLTIP}
                  value={<NumericHelper value={campaign?.budgetSpent} config={{ trimTo: 5 }} showTooltip />}
                />
                <FieldItem
                  label="Impressions"
                  className={styles.performance_item}
                  value={numericHelper(campaign?.totalCurrentImpressions ?? '')}
                />
                <FieldItem
                  label="Clicks"
                  className={styles.performance_item}
                  value={numericHelper(campaign?.totalCurrentClicks ?? '')}
                />
                <FieldItem
                  label="Click-Through Rate(CTR)"
                  className={styles.performance_item}
                  tooltip={NUMERIC_ROUNDING_TWO_TOOLTIP}
                  value={numericHelper(campaign?.ctr ?? '', { append: '%', appendPosition: 'end' })}
                />
                <FieldItem
                  label="ROAS"
                  className={styles.performance_item}
                  tooltip={NUMERIC_ROUNDING_TWO_TOOLTIP}
                  value={numericHelper(`${campaign?.roas}`)}
                />
              </div>
            </div>
          </>
        )}
        {campaign?.status === StatusType.Draft && isDraftBarVisible && (
          <WarningBar
            label={`This Campaign is
              still in Draft status.
              ${isEmpty(campaign?.adItemMapping) ? ` Click on "+ New Ad Item" on top navigation bar to continue` : ''}
              } ${campaign?.allowSubmitForApproval
                ? ' Remember to Click “Submit for Approval” on top navigation bar once you finished.'
                : ''
              } `}
            containerClass={styles.draft_campaign_bar}
            onCloseClick={() => setIsDraftBarVisible(false)}
          />
        )}
        {!isLoadingCampaign && !!ctaScenarios.length && (
          <SuggestedActionsSection scenarios={ctaScenarios} getCtaHandler={getCampaignCtaHandler} />
        )}
        <CarterTabs tabs={tabs} noPadding variant="pill" onChange={handleTabChange} activeTab={currentTab} />
      </div>
      <Dialog maxWidth="md" fullWidth open={isSubmitModalVisible} onClose={handleSubmitModalClose}>
        <SubmitForReview
          campaign={campaign as any}
          onCloseClick={handleSubmitModalClose}
          onSubmitClick={handleCampaignRequestSubmit}
        />
      </Dialog>
    </div>
  );
};

CampaignDetails.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Campaign Details' }}>
      <CampaignWarningProvider>{page}</CampaignWarningProvider>
    </InternalLayout>
  );
};

export default CampaignDetails;
