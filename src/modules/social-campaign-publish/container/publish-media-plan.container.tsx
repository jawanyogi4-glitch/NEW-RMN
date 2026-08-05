import { useRouter } from 'next/router';
import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import useSWR from 'swr';
import { HierarchicalMediaPlanSaveResult, StatusType } from 'types';
import { Badge, Button, ButtonGroup, TabItem } from 'carter-dsl';
import { NextPageWithLayout } from '@/types/common';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import ROUTES from '@/common/routes';
import { isMediaPlanPublishable } from '@/modules/social-campaign-details/helpers/channel-edit.helper';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import styles from '../styles/publish-media-plan.module.scss';
import MediaPlanHeader from '../components/header.component';
import MediaPlanDetails from '../components/media-plan-details.component';
import VersionSelector from '../components/version-selector.component';
import { MediaPlanTabWithActivity } from '../components/media-plan-tab-with-activity.component';
import { MediaPlanVersionIdObject } from '../helpers/media-plan-types';
import { OverviewTab } from '../components/tabs/overview-tab.component';
import { CampaignsTab } from '../components/tabs/campaigns-tab.component';
import { generateOverviewTabData } from '../helpers/overview-data-aggregator.helper';

// const CampaignDurationField = (props: Partial<Record<'startDate' | 'endDate', string | Date | null>>) => {
//   const { startDate, endDate } = props;
//   if (!startDate && !endDate) {
//     return <Typography>--</Typography>;
//   }
//   const dayDifference = getAdItemDayDifference(startDate, endDate);
//   return (
//     <div className={styles.duration_container}>
//       <DateTime
//         date={startDate || ''}
//         dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
//         hideTime
//         dateStyle={{
//           variant: 'body-semibold',
//           color: carterColors['text-900'],
//         }}
//       />
//       {' - '}
//       <DateTime
//         date={endDate || ''}
//         dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
//         hideTime
//         roundOff
//         dateStyle={{
//           variant: 'body-semibold',
//           color: carterColors['text-900'],
//         }}
//       />
//       <Typography variant="body-medium" color={carterColors['text-700']}>
//         {`(${dayDifference} days)`}
//       </Typography>
//     </div>
//   );
// };

const PublishMediaPlanContainer: NextPageWithLayout = () => {
  const router = useRouter();
  const mediaPlanService = useMemo(() => new UnifiedMediaPlanService(), []);

  // Create a ref to store the activity logs refetch function
  const activityLogsRefetchRef = useRef<(() => void) | null>(null);

  const {
    data: mediaPlanData,
    isLoading: _isMediaPlanLoading,
    mutate: mediaPlanMutate,
  } = useSWR(router.query.id ? { key: 'media-plan-details', mediaPlanId: router.query.id as string } : null, payload =>
    mediaPlanService.getMediaPlanById({ mediaPlanId: payload.mediaPlanId }, { silent: true }),
  );

  // Fetch version groups for the unified campaign
  const { data: versionGroupsData, isLoading: isVersionsLoading } = useSWR(
    router?.query?.unifiedCampaignId
      ? { key: 'media-plan-version-details', unifiedCampaignId: router?.query?.unifiedCampaignId }
      : null,
    () =>
      mediaPlanService.getMediaPlanVersionGroups(
        {
          campaignId: router?.query?.unifiedCampaignId,
          page: 1,
          pageSize: 100,
        },
        { silent: true },
      ),
  );
  const handleVersionChange = (mediaPlanId: string) => {
    router.push({
      pathname: router.pathname,
      query: { ...router.query, id: mediaPlanId },
    });
  };

  const transformedVersionGroups = useMemo(() => {
    if (!versionGroupsData?.content) return [];

    return versionGroupsData.content
      .filter(group => group?.majorVersion && group?.versions)
      .map(group => ({
        majorVersion: group?.majorVersion!,
        versions: group
          ?.versions!.filter(v => v?.versionString && v?.mediaPlan?.id && v?.mediaPlan?.name && v?.mediaPlan?.version)
          .map(v => ({
            versionString: v?.versionString!,
            mediaPlan: {
              id: v?.mediaPlan!.id!,
              name: v?.mediaPlan!.name!,
              version: v?.mediaPlan!.version!,
              createdAt: v?.mediaPlan!.createdAt!,
              status: v?.mediaPlan!.status,
            },
          })),
      }));
  }, [versionGroupsData]);

  // Get the latest major version (versionString doesn't include "manual" or "auto")
  const latestMajorVersionId = useMemo(() => {
    if (!versionGroupsData?.content) return null;

    let latestVersion = null;
    let latestDate = null;

    for (const group of versionGroupsData.content) {
      if (!group?.versions) continue;

      for (const version of group.versions) {
        const versionString = version?.versionString || '';
        const isMajorVersion =
          !versionString.toLowerCase().includes('manual') && !versionString.toLowerCase().includes('auto');

        if (isMajorVersion && version?.mediaPlan?.id && version?.mediaPlan?.createdAt) {
          const createdDate = new Date(version.mediaPlan.createdAt);
          if (!latestDate || createdDate > latestDate) {
            latestDate = createdDate;
            latestVersion = version.mediaPlan.id;
          }
        }
      }
    }

    return latestVersion;
  }, [versionGroupsData]);

  // Set latest major version as default if no version is selected
  useEffect(() => {
    if (latestMajorVersionId && !router.query.id && router.query.unifiedCampaignId && !isVersionsLoading) {
      router.replace({
        pathname: router.pathname,
        query: { ...router.query, id: latestMajorVersionId },
      });
    }
  }, [latestMajorVersionId, router.query.id, router.query.unifiedCampaignId, router, isVersionsLoading]);

  // to create object of id with version data like {id: version _data}
  const versionLookup = useMemo(() => {
    const versions = transformedVersionGroups?.reduce((acc, group) => {
      group.versions?.forEach(version => {
        const id = version.mediaPlan?.id;
        if (id) acc[id] = version;
      });
      return acc;
    }, {} as Record<string, MediaPlanVersionIdObject>);
    return versions;
  }, [transformedVersionGroups]);

  const currentVersionString = transformedVersionGroups?.find(g =>
    g.versions?.some(v => v?.mediaPlan?.id === router.query.id),
  )?.majorVersion;

  const publishMediaPlan = async () => {
    try {
      const response = await mediaPlanService.publishMediaPlan({ mediaPlanId: router.query.id as string });
      if (response?.data?.publishMediaPlan) {
        showAlert({
          title: 'Media Plan Published Successfully',
          variant: 'success',
        });
        router.back();
      }
    } catch (_error) {
      showAlert({
        title: 'Media Plan Published Failed',
        variant: 'danger',
      });
    }
  };

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: dspData } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels(
        {
          page: 1,
          pageSize: 20,
          filters: {},
          sort: '',
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  // Helper function to get all ad items from nested campaigns
  const allAdItems = useMemo(() => {
    if (!mediaPlanData?.campaigns?.length) return [];
    return (mediaPlanData.campaigns || []).flatMap(campaign => campaign?.adItems || []);
  }, [mediaPlanData]);

  // Helper function to get all creatives from nested ad items
  // const allCreatives = useMemo(() => {
  //   if (!mediaPlanData?.campaigns?.length) return [];
  //   return (mediaPlanData.campaigns || []).flatMap(campaign =>
  //     (campaign?.adItems || []).flatMap(adItem => adItem?.creatives || []),
  //   );
  // }, [mediaPlanData]);

  // Calculate the earliest start date and latest end date from all campaigns
  // const campaignDateRange = useMemo(() => {
  //   if (!mediaPlanData?.campaigns?.length) {
  //     return {
  //       startDate: allAdItems?.[0]?.startDate || null,
  //       endDate: allAdItems?.[0]?.endDate || null,
  //     };
  //   }

  //   let earliestStart: string | Date | null = null;
  //   let latestEnd: string | Date | null = null;

  //   mediaPlanData.campaigns.forEach(campaign => {
  //     if (campaign?.startDate) {
  //       const startDate = new Date(campaign.startDate);
  //       if (!earliestStart || startDate < new Date(earliestStart)) {
  //         earliestStart = campaign.startDate;
  //       }
  //     }

  //     if (campaign?.endDate) {
  //       const endDate = new Date(campaign.endDate);
  //       if (!latestEnd || endDate > new Date(latestEnd)) {
  //         latestEnd = campaign.endDate;
  //       }
  //     }
  //   });

  //   // Fallback to allAdItems if no campaign dates found
  //   return {
  //     startDate: earliestStart || allAdItems?.[0]?.startDate || null,
  //     endDate: latestEnd || allAdItems?.[0]?.endDate || null,
  //   };
  // }, [mediaPlanData, allAdItems]);

  // Calculate total budget from all campaigns
  // const totalBudget = useMemo(() => {
  //   if (!mediaPlanData?.campaigns?.length) return 0;
  //   return mediaPlanData.campaigns.reduce((sum, campaign) => {
  //     return sum + (campaign?.totalBudget || 0);
  //   }, 0);
  // }, [mediaPlanData]);

  const handleBudgetUpdate = useCallback(() => {
    if (activityLogsRefetchRef.current) {
      activityLogsRefetchRef.current();
    }
  }, []);

  const overviewData = useMemo(() => {
    if (!mediaPlanData) return null;
    const dspChannels = (dspData?.content || []).map(channel => ({
      code: channel?.code || '',
      name: channel?.name?.replace(/dsp/, '').trim() || '',
      logoUrl: channel?.logoUrl || '',
      isEnabled: channel?.isEnabled || false,
    }));
    return generateOverviewTabData(mediaPlanData as HierarchicalMediaPlanSaveResult, dspChannels);
  }, [mediaPlanData, dspData]);

  const dspChannelTabs: TabItem[] = useMemo(() => {
    if (!mediaPlanData?.campaigns?.length || !dspData?.content?.length) return [];
    const dspCodes = mediaPlanData.campaigns.map(campaign => campaign?.dspCode).filter(Boolean);

    return dspData.content
      .filter(channel => channel?.isEnabled && channel?.code && dspCodes.includes(channel.code))
      .map((channel, index) => {
        const adItemCount = allAdItems.filter(adItem => adItem?.dspCode === channel?.code).length || 0;
        const formattedCount = adItemCount.toString().padStart(2, '0');
        const platformName = channel?.name?.replace(/dsp/, '').trim();

        return {
          label: (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {platformName}
              {adItemCount > 0 && <Badge>{formattedCount}</Badge>}
            </span>
          ),
          value: platformName || channel?.code || index.toString(),
          content: MediaPlanDetails as any,
          contentProps: { mediaPlan: mediaPlanData, type: channel?.code },
          icon: <img src={channel?.logoUrl} className="channel-logo channel-logo-small" alt={channel?.name} />,
          iconPosition: 'start',
        };
      });
  }, [mediaPlanData, dspData, allAdItems]);

  const activityTitle = currentVersionString ? `Version ${currentVersionString}.0 Activity` : 'Recent Activity';

  const [activeTab, setActiveTab] = useState<'overview' | 'campaigns'>('overview');

  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value as 'overview' | 'campaigns');
  }, []);
  const activityShellProps = {
    versionLookup,
    mediaPlanId: mediaPlanData?.mediaPlan?.id || '',
    activityTitle,
    activityLogsRefetchRef,
  };
  const tabButtons = useMemo(() => {
    if (!overviewData) return [];
    const dspCount = dspChannelTabs.length;

    return [
      { label: 'Overview', value: 'overview' },
      {
        label: 'Campaigns',
        value: 'campaigns',
        endIcon: dspCount > 0 ? <Badge>{String(dspCount)}</Badge> : undefined,
      },
    ];
  }, [overviewData, dspChannelTabs.length]);

  // const fieldsData = [
  //   {
  //     key: 'name',
  //     label: 'Campaign Name',
  //     value: (
  //       <LabelToolTip
  //         label={mediaPlanData?.campaigns?.[0]?.name || ''}
  //         trimLength={20}
  //         labelClassName={styles.field_value}
  //       />
  //     ),
  //   },
  //   {
  //     key: 'campaign',
  //     label: 'Media Plan ID',
  //     value: (
  //       <Typography variant="body-semibold" color={carterColors['text-900']}>
  //         {mediaPlanData?.mediaPlan?.id || ''}
  //       </Typography>
  //     ),
  //   },
  //   {
  //     key: 'objective',
  //     label: 'Campaign Objective',
  //     value: (
  //       <Typography variant="body-semibold" color={carterColors['text-900']}>
  //         {mediaPlanData?.campaigns?.[0]?.objective || ''}
  //       </Typography>
  //     ),
  //   },
  //   {
  //     key: 'advertiser',
  //     label: 'Advertiser Name',
  //     value: (
  //       <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={30}>
  //         {mediaPlanData?.mediaPlan?.advertiserName || mediaPlanData?.campaigns?.[0]?.advertiserId || ''}
  //       </Typography>
  //     ),
  //   },
  //   {
  //     key: 'total_budget',
  //     label: 'Total Budget',
  //     value: (
  //       <Typography variant="body-semibold" color={carterColors['text-900']}>
  //         {numericHelper(budgetDivideByHundred(totalBudget), {
  //           append: '$',
  //           includeZero: true,
  //         }) || ''}
  //       </Typography>
  //     ),
  //   },
  //   {
  //     key: 'total_ad_items',
  //     label: 'Total Ad Items',
  //     value: (
  //       <Typography variant="body-semibold" color={carterColors['text-900']}>
  //         {allAdItems?.length || 0}
  //       </Typography>
  //     ),
  //   },
  //   {
  //     key: 'total_creatives',
  //     label: 'Total Creatives',
  //     value: (
  //       <Typography variant="body-semibold" color={carterColors['text-900']}>
  //         {allCreatives?.length || 0}
  //       </Typography>
  //     ),
  //   },
  //   {
  //     key: 'created_on',
  //     label: 'Duration',
  //     value: <CampaignDurationField startDate={campaignDateRange.startDate} endDate={campaignDateRange.endDate} />,
  //   },
  // ];

  return (
    <div className={styles.media_container}>
      <MediaPlanHeader
        onBackClick={() =>
          router.query.unifiedCampaignId
            ? router.push(`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${router.query.unifiedCampaignId}`)
            : router.back()
        }
        backTitle="Campaign Details"
        ActionComponent={() => (
          <>
            <Button
              size="small"
              variant="secondary"
              onClick={() =>
                router.query.unifiedCampaignId
                  ? router.push(`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${router.query.unifiedCampaignId}`)
                  : router.back()
              }
            >
              Close
            </Button>
            {![StatusType.Completed, 'accepted'].includes(mediaPlanData?.mediaPlan?.status as string) && (
              <Button
                size="small"
                type="submit"
                variant="primary"
                onClick={publishMediaPlan}
                disabled={!isMediaPlanPublishable(mediaPlanData?.mediaPlan?.status)}
              >
                Publish
              </Button>
            )}
          </>
        )}
        VersionSelectorComponent={() => (
          <VersionSelector
            versionLookup={versionLookup}
            versionGroups={transformedVersionGroups}
            currentMediaPlanId={router.query.id as string}
            onVersionChange={handleVersionChange}
            isLoading={isVersionsLoading}
          />
        )}
        isLoading={_isMediaPlanLoading || isVersionsLoading}
        status={mediaPlanData?.mediaPlan?.status || ''}
      />
      <div className={styles.content_container}>
        <div className={styles.budget_section_container}>
          {tabButtons.length > 0 && (
            <>
              <ButtonGroup buttons={tabButtons} value={activeTab} onChange={handleTabChange} />
              {activeTab === 'overview' && overviewData && (
                <OverviewTab
                  budgetSummary={overviewData.budgetSummary}
                  prePublishChecks={overviewData.prePublishChecks}
                  mediaPlan={mediaPlanData as HierarchicalMediaPlanSaveResult}
                  mediaPlanRefetch={mediaPlanMutate}
                  onBudgetUpdate={handleBudgetUpdate}
                  unifiedCampaignId={router.query.unifiedCampaignId as string | undefined}
                />
              )}
              {activeTab === 'campaigns' && (
                <MediaPlanTabWithActivity {...activityShellProps}>
                  <CampaignsTab tabs={dspChannelTabs} />
                </MediaPlanTabWithActivity>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

PublishMediaPlanContainer.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Media Plan' }} hideSidebar>
      {page}
    </InternalLayout>
  );
};

export default PublishMediaPlanContainer;
