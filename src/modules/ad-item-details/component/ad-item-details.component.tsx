import { Button, CarterTabs, CarterTabType, Chip, Typography } from 'shyftlabs-dsl';
import { AdItem, EnumCtaScenario, EnumEntityType, StatusType } from 'types';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import { Skeleton } from '@/lib/material-ui';
import { PlusIcon } from '@/lib/icons';
import { useAdItemHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { AdItemWarnings } from '@/common/constants';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import SuggestedActionsSection from '@/components/suggested-actions-section/suggested-actions-section.component';
import useCtaScenarios from '@/common/hooks/cta-scenarios.hook';
import { getAdItemCtaHandler as getAdItemCtaHandlerFromMap } from '@/modules/ad-item-details/helper/ad-item-cta.helper';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { isCampaignActionAllowed } from '@/common/helpers';
import { useAdItemDetailsView } from '../context/ad-item-details-view.context';
import styles from '../styles/ad-item-details.module.scss';
import AdItemBasicDetails from './ad-item-overview/ad-item-basic-details/ad-item-basic-details.component';
import BudgetCard from './ad-item-overview/ad-item-budget-card/ad-item-budget-card.component';
import AdItemCreatives from './ad-item-creatives/ad-item-creatives.component';
import AdItemConfigs from './ad-item-configs/ad-item-configs.component';
import AdItemInsights from './ad-item-insights/ad-item-insights.component';
import AdItemPerformance from './ad-item-performance/ad-item-performance.component';
import AdItemTargetingPerformance from './ad-item-targeting-performance/ad-item-targeting-performance.component';
import AdItemTargetingPerformanceV2 from './ad-item-targeting-performance-v2/ad-item-targeting-performance-v2.component';

const AdItemDetails = () => {
  const router = useRouter();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const { adItem, isLoading, warnings, canEditAdItem, canAddCreative, clearWarning, refetchAdItemDetails } =
    useAdItemDetailsView();
  const { handleAdItemEdit, onStatusClick } = useAdItemHelper();
  const { showTargetingPerformance } = useConfigs();
  const { showAdItemsInsights: enableAdItemInsights, showTargetingPerformance: enableTargetingPerformance } =
    useFeatureFlag();
  const { isAdvertiser } = useUser();
  const campaignId = adItem?.campaignId ?? '';

  const { scenarios: ctaScenarios, refetchScenarios } = useCtaScenarios(EnumEntityType.AdItem, adItem?.id);

  const refetchAdItemDetailsWithScenarios = () => {
    refetchAdItemDetails();
    refetchScenarios();
  };

  const getAdItemCtaHandler = (scenario?: EnumCtaScenario | null) => {
    if (!adItem) {
      return undefined;
    }
    return getAdItemCtaHandlerFromMap(scenario, {
      onAddCreative: () =>
        router.push({ pathname: ROUTES.CREATIVE.ADD_CREATIVE, query: { campaignId, adItemId: adItem.id } }),
      onResumeAdItem: () => onStatusClick(adItem, refetchAdItemDetailsWithScenarios),
      onEditAdItem: () => handleAdItemEdit(adItem),
      onIncreaseBudget: () => handleAdItemEdit(adItem, { validate: true, section: 'budget' }),
      onSubmitForApproval: () =>
        router.push({
          pathname: `${ROUTES.CAMPAIGN.BASE}/${campaignId}`,
          query: { submitForApproval: 'true' },
        }),
      onViewRequest: () => router.push({ pathname: ROUTES.APPROVAL_REQUEST.BASE }),
      onReviewCreatives: () => handleTabChange('linked creatives'),
    });
  };

  const tabs = useMemo(() => {
    const baseTabs: Array<CarterTabType> = [];
    baseTabs.push({
      title: 'Linked Creatives',
      component: AdItemCreatives,
      additionalData: {
        refetchAdItemDetailsWithScenarios,
      },
    });

    baseTabs.push({
      title: 'Performance',
      component: AdItemPerformance,
    });

    if (enableAdItemInsights) {
      baseTabs.push({
        title: 'Insights',
        component: AdItemInsights,
        additionalData: {
          refetchAdItemDetailsWithScenarios,
        },
      });
    }

    if (enableTargetingPerformance) {
      if (showTargetingPerformance?.isv2Update) {
        baseTabs.push({
          title: 'Targeting Performance',
          component: AdItemTargetingPerformanceV2,
        });
      } else {
        baseTabs.push({
          title: 'Targeting Performance',
          component: AdItemTargetingPerformance,
        });
      }
    }

    baseTabs.push({
      title: 'Ad Item Config',
      component: AdItemConfigs,
    });
    return baseTabs;
  }, [enableAdItemInsights, adItem, showTargetingPerformance, enableTargetingPerformance]);
  const isAdItemAllowed = isCampaignActionAllowed(adItem as AdItem, isAdvertiser);
  const hasAdItemEditAccess = isAdItemAllowed && canEditAdItem;
  const hasCreativeAddAccess = isAdItemAllowed && canAddCreative;
  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoading}
        title={
          <div className={styles.page_title}>
            <Chip disabled label={adItem?.id} />
            <Typography variant="body-large-semibold" trimLength={30}>
              {adItem?.name}
            </Typography>
          </div>
        }
        backUrl={`${ROUTES.CAMPAIGN.BASE}/${campaignId}`}
        breadcrumbs={[
          { label: 'Campaign Overview', url: ROUTES.CAMPAIGN.BASE },
          {
            label: adItem?.campaignName ?? '',
            url: campaignId ? `${ROUTES.CAMPAIGN.BASE}/${campaignId}` : undefined,
          },
          {
            label: adItem?.name ?? '',
          },
        ]}
        ActionComponent={() => (
          <div className={styles.header_actions_container}>
            {hasAdItemEditAccess && (
              <Button
                label="Edit Ad Item"
                disabled={adItem?.status === StatusType.Pending}
                variant="text-only"
                size="small"
                onClick={() => handleAdItemEdit(adItem as AdItem)}
              />
            )}
            {hasCreativeAddAccess && (
              <Button
                label="New Creative"
                variant="primary"
                size="small"
                iconPosition="left"
                icon={<PlusIcon />}
                onClick={() =>
                  router.push({ pathname: ROUTES.CREATIVE.ADD_CREATIVE, query: { campaignId, adItemId: adItem?.id } })
                }
              />
            )}
          </div>
        )}
      />
      <div className={styles.body_container}>
        {isLoading ? (
          <div className={styles.overview_container}>
            <Skeleton width="75%" height={170} variant="rectangular" />
            <Skeleton width="25%" height={170} variant="rectangular" />
          </div>
        ) : (
          <div className={styles.overview_container}>
            <AdItemBasicDetails />
            <BudgetCard />
          </div>
        )}
        {Number(warnings?.length) > 0 && (
          <div className={styles.warnings_container}>
            {warnings?.map(item => (
              <WarningBar
                label={AdItemWarnings[item]}
                key={item}
                containerClass={styles.bar_container}
                onCloseClick={() => clearWarning(item)}
              />
            ))}
          </div>
        )}
        {!isLoading && !!ctaScenarios.length && (
          <SuggestedActionsSection scenarios={ctaScenarios} getCtaHandler={getAdItemCtaHandler} />
        )}
        {!isLoading && (
          <CarterTabs activeTab={currentTab} onChange={handleTabChange} tabs={tabs} variant="pill" noPadding />
        )}
      </div>
    </div>
  );
};

export default AdItemDetails;
