import { useRouter } from 'next/router';
import { Badge, Button, carterColors, CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import useSWR from 'swr';
import { HierarchicalMediaPlanSaveResult, StatusType } from 'types';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import { CloseIcon, InfoIcon } from '@/lib/icons';
// import FieldItem from '@/components/field-item/field-item.component';
// import DateTime from '@/components/data-grid/date-time/date-time.component';
// import { DATE_FORMAT } from '@/common/constants';
// import { numericHelper } from '@/common/helpers';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
// import { budgetDivideByHundred } from '@/common/social.helper';
// import { getAdItemDayDifference } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
// import { LabelToolTip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import styles from '../styles/publish-media-plan.module.scss';
import MediaPlanHeader from '../components/header.component';
import MediaPlanDetails from '../components/media-plan-details.component';
import VersionSelector from '../components/version-selector.component';
import { MediaPlanTabWithActivity } from '../components/media-plan-tab-with-activity.component';
import { getVersionEdgeByMediaPlanId } from '../helpers/media-plan-helper';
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

  const baseVersion =
    getVersionEdgeByMediaPlanId(transformedVersionGroups, router.query.id, 'last')?.mediaPlan?.id ?? '';

  const currentVersionString = versionLookup[baseVersion]?.versionString;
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

  const dspChannelTabs: CarterTabType[] = useMemo(() => {
    if (!mediaPlanData?.campaigns?.length || !dspData?.content?.length) return [];
    const dspCodes = mediaPlanData.campaigns.map(campaign => campaign?.dspCode).filter(Boolean);

    return dspData.content
      .filter(channel => channel?.isEnabled && channel?.code && dspCodes.includes(channel.code))
      .map(channel => {
        const adItemCount = allAdItems.filter(adItem => adItem?.dspCode === channel?.code).length || 0;
        const formattedCount = adItemCount.toString().padStart(2, '0');
        const platformName = channel?.name?.replace(/dsp/, '').trim();

        return {
          title: (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {platformName}
              {adItemCount > 0 && (
                <Badge variant="secondary" customStyle={{ name: '', styles: 'padding: 8px' }} label={formattedCount} />
              )}
            </span>
          ),
          component: MediaPlanDetails,
          additionalData: { mediaPlan: mediaPlanData, type: channel?.code },
          iconProps: {
            icon: <img src={channel?.logoUrl} className="channel-logo channel-logo-small" alt={channel?.name} />,
            horizontalAlign: 'left',
          },
        };
      });
  }, [mediaPlanData, dspData, allAdItems]);

  const activityTitle = currentVersionString ? `Version ${currentVersionString} Activity` : 'Recent Activity';

  const mainTabs: CarterTabType[] = useMemo(() => {
    if (!overviewData) return [];
    const dspCount = dspChannelTabs.length;
    const activityShellProps = {
      versionLookup,
      mediaPlanId: mediaPlanData?.mediaPlan?.id || '',
      activityTitle,
      activityLogsRefetchRef,
    };
    return [
      {
        title: 'Overview',
        component: () => (
          <OverviewTab
            budgetSummary={overviewData.budgetSummary}
            prePublishChecks={overviewData.prePublishChecks}
            mediaPlan={mediaPlanData as HierarchicalMediaPlanSaveResult}
            mediaPlanRefetch={mediaPlanMutate}
            onBudgetUpdate={handleBudgetUpdate}
          />
        ),
      },
      {
        title: (
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            Campaigns
            {dspCount > 0 && (
              <Badge variant="secondary" customStyle={{ name: '', styles: 'padding: 8px' }} label={String(dspCount)} />
            )}
          </span>
        ),
        component: () => (
          <MediaPlanTabWithActivity {...activityShellProps}>
            <CampaignsTab tabs={dspChannelTabs} />
          </MediaPlanTabWithActivity>
        ),
        additionalData: dspCount ? { count: dspCount } : undefined,
      },
    ];
  }, [
    overviewData,
    dspChannelTabs,
    mediaPlanData,
    mediaPlanMutate,
    handleBudgetUpdate,
    versionLookup,
    activityTitle,
    activityLogsRefetchRef,
  ]);

  const [showMessage, setShowMessage] = useState(true);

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
    <>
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
              variant="text-only"
              label="Discard"
              onClick={() =>
                router.query.unifiedCampaignId
                  ? router.push(`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${router.query.unifiedCampaignId}`)
                  : router.back()
              }
            />
            {![StatusType.Completed, 'accepted'].includes(mediaPlanData?.mediaPlan?.status as string) && (
              <Button
                size="small"
                label="Publish"
                type="submit"
                variant="primary"
                onClick={publishMediaPlan}
                disabled={!['PENDING', 'PUBLISH_PENDING'].includes(mediaPlanData?.mediaPlan?.status as string)}
              />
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
        status={mediaPlanData?.mediaPlan?.status || ''}
      />
      <div className={styles.media_container}>
        <div className={styles.content_container}>
          {showMessage && (
            <div className={styles.description_container}>

              <span title="Info">
                <InfoIcon type='info' className={styles.info_icon} />
              </span>
              <Typography variant="body-regular" color={carterColors['text-800']}>
                Some details in your Media Plan may look slightly different from what you originally entered. This is
                because our system automatically aligns your inputs with the requirements of each advertising platform
                to ensure your campaigns run smoothly and perform as intended. You may also notice additional fields
                that weren’t visible during campaign setup. These represent the exact values and configurations that
                will be passed to each platform. In other words, the Media Plan shows you the final deployment-ready
                details so you can review everything before publishing.
              </Typography>
              <span>
                <CloseIcon size={24} className={styles.close_icon} onClick={() => setShowMessage(false)} />
              </span>
            </div>
          )}
          <div className={styles.budget_section_container}>
            {mainTabs.length > 0 && <CarterTabs noPadding tabs={mainTabs} variant="pill" />}
          </div>
        </div>
      </div>
    </>
  );
};

PublishMediaPlanContainer.getLayout = page => <DataLayout title="Publish Media Plan">{page}</DataLayout>;

export default PublishMediaPlanContainer;
