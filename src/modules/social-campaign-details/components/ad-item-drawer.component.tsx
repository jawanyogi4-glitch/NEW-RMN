import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Typography, carterColors, StatusChip, CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { X } from 'lucide-react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import SocialChannel from '@/components/social-channel/social-channel.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { Drawer } from '@/lib/material-ui';
import { budgetDivideByHundred } from '@/common/social.helper';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import ROUTES from '@/common/routes';
import { LabelToolTip } from '@/components/tooltip';
import { isOffsiteEditDisabled, shouldShowOffsiteEditButton } from '../helpers/channel-edit.helper';
import { getCreativesColumns } from '../helpers/ad-item-overview.helper';
import { extractAdTargetingData } from '../helpers/ad-targeting.helper';
import styles from '../styles/ad-item-drawer.module.scss';
import CreativeOverviewTab from './tabs/creative-tab.component';
import BudgetBiddingTab from './tabs/budget-bidding-tab.component';
import AdTargetingTab from './tabs/ad-targeting-tab.component';

interface IAdItemDrawerProps {
  open: boolean;
  onClose: () => void;
  adItemId: string;
  campaignId?: string;
  unifiedCampaignId?: string;
  campaignName?: string;
  isActionable?: boolean;
  onCampaignClick?: (campaignId: string) => void;
}

const adItemService = new UnifiedAdItemService();
const creativeService = new UnifiedCreativeService();

const AdItemDrawer: React.FC<IAdItemDrawerProps> = ({
  open,
  onClose,
  adItemId,
  campaignId,
  unifiedCampaignId,
  campaignName,
  isActionable,
  onCampaignClick,
}) => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('creatives');
  const [selectedCreativeId, setSelectedCreativeId] = useState<string>('');
  const [filterResetKey, setFilterResetKey] = useState(0);

  const [creativeTableState, setCreativeTableState] = useState({
    pageNo: 1,
    pageSize: 10,
    sortBy: 'dspChannel',
    sortType: '-' as '+' | '-',
    search: '',
    filters: {} as Record<string, any>,
  });

  useEffect(() => {
    if (!open) {
      setCreativeTableState({ pageNo: 1, pageSize: 10, sortBy: 'dspChannel', sortType: '-', search: '', filters: {} });
      setFilterResetKey(k => k + 1);
    }
  }, [open]);

  const { data: adItemResponse, isLoading: _isLoadingAdItem } = useSWR(
    open && adItemId ? ['offsite-ad-item', adItemId] : null,
    () => adItemService.getOffsiteAdItemById({ id: parseInt(adItemId, 10) }),
  );

  const { data: creativesResponse, isLoading: isLoadingCreatives } = useSWR(
    open && adItemResponse?.id ? ['offsite-creatives', adItemResponse.id, creativeTableState] : null,
    () => {
      const apiFilters: any = {
        adItemLinkId: adItemResponse?.id?.toString(),
      };

      if (creativeTableState.search) {
        apiFilters.search = creativeTableState.search;
      }

      if (creativeTableState.filters.adType) {
        apiFilters.adTypes = [creativeTableState.filters.adType.value];
      }

      return creativeService.getOffsiteCreatives({
        page: creativeTableState.pageNo,
        pageSize: creativeTableState.pageSize,
        filters: apiFilters,
        sort: `${creativeTableState.sortType}${creativeTableState.sortBy}`,
      });
    },
  );

  const { data: selectedCreative } = useSWR(
    open && selectedCreativeId ? ['offsite-creative-detail-drawer', selectedCreativeId] : null,
    () => creativeService.getOffsiteCreativeById({ id: parseInt(selectedCreativeId, 10) }),
  );

  const adItemData = adItemResponse;
  const creativesData = creativesResponse?.content || [];
  const creativesTotalCount = creativesResponse?.totalCount || 0;

  const targetingData = useMemo(() => extractAdTargetingData(adItemData), [adItemData]);

  // Auto-select first creative when creatives data is available
  useEffect(() => {
    if (creativesData && creativesData.length > 0) {
      const firstCreativeId = creativesData[0]?.id;
      if (firstCreativeId) {
        setSelectedCreativeId(firstCreativeId);
      }
    } else {
      setSelectedCreativeId('');
    }
  }, [adItemId, creativesData]);

  const handleCreativeClick = useCallback((creativeId: string) => {
    setSelectedCreativeId(creativeId);
  }, []);

  // Creative table handlers
  const handleCreativeTableChange = useCallback((pageNo: number, pageSize: number, sort: any) => {
    setCreativeTableState(prev => ({
      ...prev,
      pageNo,
      pageSize,
      sortBy: sort?.[0]?.id || prev.sortBy,
      sortType: sort?.[0]?.desc ? '-' : '+',
    }));
  }, []);

  const handleCreativeSearch = useCallback((search: string) => {
    setCreativeTableState(prev => ({ ...prev, search, pageNo: 1 }));
  }, []);

  const handleCreativeFilterChange = useCallback((key: string, value: any) => {
    setCreativeTableState(prev => ({
      ...prev,
      filters: { ...prev.filters, [key]: value || undefined },
      pageNo: 1,
    }));
  }, []);

  const handleEditAdItem = () => {
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_OFFSITE_EDIT,
      query: {
        documentId: adItemData?.documentId,
        unifiedCampaignId: unifiedCampaignId ?? router.query.id,
      },
    });
  };

  const handleEditCreative = () => {
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_OFFSITE_EDIT,
      query: {
        documentId: selectedCreative?.documentId,
        unifiedCampaignId: unifiedCampaignId ?? router.query.id,
      },
    });
  };

  const showCreativeEditButton = shouldShowOffsiteEditButton(selectedCreative, isActionable);
  const isCreativeEditDisabled = isOffsiteEditDisabled(selectedCreative);

  const creativesColumns = useMemo(
    () => getCreativesColumns(handleCreativeClick, selectedCreativeId),
    [handleCreativeClick, selectedCreativeId],
  );

  // Creative filter configs
  const creativeFilterConfigs = useMemo(
    () => [
      {
        key: 'adType',
        options: [
          { label: 'Display', value: 'DISPLAY' },
          { label: 'Video', value: 'VIDEO' },
          { label: 'Native', value: 'NATIVE' },
        ],
        placeholder: 'Ad Type',
      },
    ],
    [],
  );

  const handleCampaignClick = useCallback(() => {
    if (campaignId && onCampaignClick) {
      onClose();
      onCampaignClick(campaignId);
    }
  }, [campaignId, onCampaignClick, onClose]);

  // Fields data for info grid
  const fieldsData = useMemo(
    () => [
      {
        key: 'dsp_campaign_name',
        label: 'DSP Campaign Name',
        value: campaignName ? (
          <span
            className={styles.clickable_campaign_name}
            onClick={handleCampaignClick}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && handleCampaignClick()}
          >
            <Typography variant="body-semibold" color={carterColors['brand-600']}>
              {campaignName}
            </Typography>
          </span>
        ) : (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            --
          </Typography>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        value: <StatusChip label={adItemData?.status || ''} />,
      },
      {
        key: 'type',
        label: 'Ad Item Type',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {adItemData?.adType || '--'}
          </Typography>
        ),
      },
      {
        key: 'advertiser',
        label: 'Advertiser',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {adItemData?.brandName || '--'}
          </Typography>
        ),
      },
      {
        key: 'total_budget',
        label: 'Total Budget',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.lifetimeBudget || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'remaining_budget',
        label: 'Remaining Budget',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.remainingBudget || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'start_date',
        label: 'Start Date',
        value: (
          <DateTime
            date={adItemData?.startDate || undefined}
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
            date={adItemData?.endDate || undefined}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            hideTime
            dateStyle={{
              variant: 'body-semibold',
              color: carterColors['text-900'],
            }}
          />
        ),
      },
    ],
    [adItemData, campaignName, handleCampaignClick, onCampaignClick],
  );

  // Budget & Bidding fields
  const budgetBiddingFields = useMemo(
    () => [
      {
        key: 'lifetime_budget',
        label: 'Lifetime Budget',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.lifetimeBudget || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'remaining_budget',
        label: 'Remaining Budget',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.remainingBudget || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'spend',
        label: 'Total Spend',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper value={budgetDivideByHundred(adItemData?.spend || 0)} config={{ trimTo: 2 }} showTooltip />
          </Typography>
        ),
      },
      {
        key: 'bid_strategy',
        label: 'Bid Strategy',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {adItemData?.bidStrategy || '--'}
          </Typography>
        ),
      },
      {
        key: 'media_cost',
        label: 'Media Cost',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.mediaCost || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'platform_cost',
        label: 'Platform Cost',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.platformCost || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(adItemData?.totalCost || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'roas',
        label: 'ROAS',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper value={adItemData?.roas || 0} mode="percentage" showTooltip />
          </Typography>
        ),
      },
    ],
    [adItemData],
  );

  const tabs: CarterTabType[] = [
    {
      title: 'Creatives',
      tabKey: 'creatives',
      component: CreativeOverviewTab,
      additionalData: {
        creativesData: creativesData,
        creativesColumns: creativesColumns,
        filteredTotalCount: creativesTotalCount,
        filters: creativeTableState,
        filterConfigs: creativeFilterConfigs,
        filterResetKey: filterResetKey,
        onSearch: handleCreativeSearch,
        onFilterChange: handleCreativeFilterChange,
        onTableChange: handleCreativeTableChange,
        loading: isLoadingCreatives,
        onCreativeSelect: handleCreativeClick,
        selectedCreativeId: selectedCreativeId,
        onEditCreative: handleEditCreative,
        showCreativeEditButton,
        isCreativeEditDisabled,
      },
    },
    {
      title: 'Budget & Bidding',
      tabKey: 'budget-bidding',
      component: BudgetBiddingTab,
      additionalData: {
        budgetBiddingFields,
      },
    },
    {
      title: 'Ad Targeting',
      tabKey: 'ad-targeting',
      component: AdTargetingTab,
      additionalData: {
        targetingData: targetingData,
      },
    },
  ];

  return (
    <Drawer
      anchor="right"
      onClose={onClose}
      open={open}
      sx={{
        '& .MuiDrawer-paper': {
          zIndex: 1400,
          borderRadius: 2,
          mt: 2,
          mb: 2,
          mr: 2,
          height: 'calc(100vh - 32px)',
          maxHeight: 'calc(100vh - 32px)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          width: '1022px',
        },
      }}
    >
      <div className={styles.drawer_container}>
        <div className={styles.header}>
          <div className={styles.header_left}>
            <SocialChannel logoUrl={adItemData?.dspLogoUrl as string} redirectUrl={undefined} />
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Ad Item Overview
            </Typography>
          </div>
          <button className={styles.close_button} onClick={onClose}>
            <X size={20} color={carterColors['brand-600']} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.ad_item_info}>
            <div className={styles.ad_item_name_section}>
              <LabelToolTip
                label={adItemData?.name || 'DSP Ad Item'}
                trimLength={80}
                labelClassName={styles.ad_item_name}
              />
              <div className={styles.action_buttons}>
                {adItemData?._links?.self?.href && (
                  <Button
                    label="Open in Channel"
                    variant="secondary"
                    size="small"
                    onClick={() => window.open(adItemData?._links?.self?.href || '', '_blank')}
                  />
                )}
                {shouldShowOffsiteEditButton(adItemData, isActionable) && (
                  <Button
                    label="Edit Ad Item"
                    variant="tertiary"
                    size="small"
                    disabled={isOffsiteEditDisabled(adItemData)}
                    onClick={handleEditAdItem}
                  />
                )}
              </div>
            </div>

            {/* Info Grid */}
            <div className={styles.info_grid}>
              {fieldsData.map(field => (
                <div key={field.key} className={styles.info_item}>
                  <Typography variant="body-medium" color={carterColors['text-600']} fontSize="sm">
                    {field.label}
                  </Typography>
                  {field.value}
                </div>
              ))}
            </div>
          </div>

          {/* Tabs Section */}
          <div className={styles.tabs_section}>
            <div className={styles.tabs_container}>
              <CarterTabs tabs={tabs} noPadding variant="pill" activeTab={activeTab} onChange={setActiveTab} />
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
};

export default AdItemDrawer;
