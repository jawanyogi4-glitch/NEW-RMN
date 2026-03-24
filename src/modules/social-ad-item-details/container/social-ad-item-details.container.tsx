import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { StatusType, UnifiedAdItem, WarningType } from 'types';
import { Button, carterColors, CarterTabType, Chip, Typography } from 'shyftlabs-dsl';
import { isOffsiteCampaignActionAllowed, toTitleCase } from '@/common/helpers';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
import PageHeader from '@/components/page-header/page-header.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { AdItemWarnings, DATE_FORMAT } from '@/common/constants';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import { PlusIcon } from '@/lib/icons';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { useSocialAdItemHelper } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import DetailsPageLayout from '@/layouts/details-page-layout/details-page-layout';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { budgetDivideByHundred } from '@/common/social.helper';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import styles from '../styles/social-ad-item-details.module.scss';
import LinkedSocialCreatives from '../components/tabs/linked-social-creatives.component';
import PerformanceTabComponent from '../components/tabs/performance-tab.component';
import AdItemConfigTabComponent from '../components/tabs/ad-item-config-tab.component';
import TargetingPerformanceTabComponent from '../components/tabs/targeting-performance-tab.component';

const SocialAdDetails: NextPageWithLayout = () => {
  const socialAdItemService = useMemo(() => new UnifiedAdItemService(), []);
  const [adItemWarnings, setAdItemWarnings] = useState<WarningType[]>([]);
  const [filteringDSPChannelCode, setFilteringDSPChannelCode] = useState<string | undefined>(undefined);
  const { setChatContext } = useChatAgent();
  const router = useRouter();
  const { query } = router;
  const socialAdItemId = query.id as string;
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const { isLoading, isValidating, data } = useSWR(
    { key: 'socialAdItemId', id: socialAdItemId },
    payload =>
      socialAdItemId
        ? socialAdItemService.getAdItemById(
            {
              id: payload.id,
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: response => {
        setChatContext({
          id: response?.data?.getUnifiedAdItem?.id ?? '',
          name: response?.data?.getUnifiedAdItem?.name ?? '',
          type: AgentContextType.AD_ITEM,
        });
      },
    },
  );

  const adItem = data?.data?.getUnifiedAdItem as UnifiedAdItem;
  const campaignId = adItem?.campaignId ?? '';

  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: configData } = useSWR(
    {
      key: 'config-details',
      channels: adItem?.adAccounts?.map(adAccount => adAccount?.dspCode ?? '') ?? [],
    },
    payload =>
      configService.findOffsiteCampaignConfig({
        channels: payload.channels,
        requestedFields: ['ad_type', 'budget_pacing'],
      }),
  );

  const tabs: CarterTabType[] = [
    {
      title: 'Performance',
      component: PerformanceTabComponent,
      additionalData: {
        socialAdItemId,
        filteringDSPChannelCode,
      },
    },
    {
      title: 'Ad Item Config',
      component: AdItemConfigTabComponent,
      additionalData: {
        adItem,
        configData,
      },
    },
    {
      title: 'Targeting Performance',
      component: TargetingPerformanceTabComponent,
      additionalData: {
        socialAdItemId,
      },
    },
    {
      title: 'Linked Creatives',
      component: LinkedSocialCreatives,
      additionalData: {
        adItem,
        configData,
        filteringDSPChannelCode,
      },
    },
  ];

  const isLoadingSocialAdItem = isLoading || isValidating;
  const offsiteAdItem = data?.data?.getUnifiedAdItem;
  const { hasFullAccess } = useSocialCampaignPermission();
  const isNotActionable = [StatusType.Inactive, StatusType.Completed].includes(offsiteAdItem?.status as StatusType);

  const { isAdvertiser } = useUser();
  const { handleSocialAdItemEdit } = useSocialAdItemHelper();

  const channels = offsiteAdItem?.adAccounts ? offsiteAdItem?.adAccounts?.map(data => data?.logoUrl) : [];
  const fieldsData = [
    {
      key: 'status',
      label: 'Status',
      value: getStatusChipForSocialCampaign(adItem),
    },
    {
      key: 'advertiser',
      label: 'Advertiser',
      value: (
        <Typography variant="body-semibold" trimLength={30} color={carterColors['text-900']}>
          {adItem?.advertiserName}
        </Typography>
      ),
    },
    {
      key: 'type',
      label: 'Ad Item Type',
      value: (
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          {adItem?.adTypes?.map(item => toTitleCase(item ?? '')).join(', ')}
        </Typography>
      ),
    },
    {
      key: 'created_by',
      label: 'Created By',
      value: (
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          {adItem?.ownerName}
        </Typography>
      ),
    },
    {
      key: 'created_on',
      label: 'Created On',
      value: (
        <DateTime
          date={adItem?.createdAt}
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
      key: 'start_date',
      label: 'Start Date',
      value: (
        <DateTime
          date={adItem?.startDate}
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
          date={adItem?.endDate}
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
      key: 'channel',
      label: 'Channel',
      value: (
        <div className="channel-logo-container">
          {channels && channels?.length > 0
            ? channels.map((data, index) => (
                <img key={index} src={data ?? ''} className="channel-logo channel-logo-large" alt="Channel logo" />
              ))
            : '--'}
        </div>
      ),
    },
  ];
  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoadingSocialAdItem}
        title={
          <div className={styles.page_title}>
            <Chip disabled label={offsiteAdItem?.id} />
            <Typography variant="body-large-semibold" trimLength={30}>
              {offsiteAdItem?.name}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'Campaigns', url: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE },
          {
            label: offsiteAdItem?.campaignName ?? '',
            url: campaignId ? `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}` : undefined,
          },
          {
            label: adItem?.name ?? '',
          },
        ]}
        ActionComponent={() => (
          <div className={styles.header_actions_container}>
            {!isNotActionable &&
              hasFullAccess &&
              isOffsiteCampaignActionAllowed(offsiteAdItem as UnifiedAdItem, isAdvertiser) && (
                <Button
                  label="Edit Ad Item"
                  disabled={offsiteAdItem?.status === StatusType.Pending}
                  variant="text-only"
                  size="small"
                  onClick={() => handleSocialAdItemEdit(offsiteAdItem as UnifiedAdItem)}
                />
              )}
            {![StatusType.Inactive, StatusType.Completed].includes(offsiteAdItem?.status as StatusType) &&
              isOffsiteCampaignActionAllowed((offsiteAdItem ?? {}) as UnifiedAdItem, isAdvertiser) &&
              hasFullAccess && (
                <Button
                  label="New Creative"
                  variant="primary"
                  size="small"
                  iconPosition="left"
                  icon={<PlusIcon />}
                  data-testid="creative-new-creative-button"
                  onClick={() =>
                    router.push({
                      pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE,
                      query: {
                        campaignId,
                        adItemId: offsiteAdItem?.id,
                      },
                    })
                  }
                />
              )}
          </div>
        )}
      />

      {adItemWarnings.length > 0 && (
        <div className={styles.warnings_container}>
          {adItemWarnings.map(item => (
            <WarningBar
              label={AdItemWarnings[item]} // Change as per social integration warnings
              key={item}
              onCloseClick={() => setAdItemWarnings(prev => prev.filter(prevItem => prevItem !== item))}
            />
          ))}
        </div>
      )}
      <DetailsPageLayout
        fieldsData={fieldsData}
        tabs={tabs}
        budgetTitle="Ad Item Budget"
        budget={{
          adSpent: budgetDivideByHundred(offsiteAdItem?.spend ?? 0),
          totalBudget: budgetDivideByHundred(offsiteAdItem?.lifetimeBudget),
        }}
        currentTab={currentTab}
        handleTabChange={handleTabChange}
        channels={offsiteAdItem?.adAccounts?.filter(Boolean) as any}
        onFilterSelection={(dspCode?: string) => {
          setFilteringDSPChannelCode(dspCode);
        }}
        selectedChannelCode={filteringDSPChannelCode}
      />
    </div>
  );
};

SocialAdDetails.getLayout = page => {
  return (
    <InternalLayout>
      <CampaignWarningProvider>{page}</CampaignWarningProvider>
    </InternalLayout>
  );
};

export default SocialAdDetails;
