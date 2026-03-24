import React, { useMemo, useState, useCallback } from 'react';
import useSWR from 'swr';
import { Row } from '@tanstack/react-table';
import { OffsiteCampaign, OffsiteAdItem, OffsiteStatusType, UnifiedCampaign } from 'types';
import { useQueryHelper } from '@/common/query-helper.hook';
import { SOCIAL_CAMPAIGN_STATUS } from '@/common/picker-options';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import DynamicTableLayout from '@/layouts/details-page-layout/dynamic-table-layout';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { getChannelStatusColumns, OffsiteCampaignWithAdItems } from '../../helpers/channel-status.helper';
import CampaignOverviewDrawer from '../campaign-overview-drawer.component';
import AdItemDrawer from '../ad-item-drawer.component';
import styles from '../../styles/channel-status.module.scss';

interface ChannelStatusComponentProps {
  campaignId?: string;
  configData?: any;
  campaign?: UnifiedCampaign;
}

const ChannelStatusComponent: React.FC<ChannelStatusComponentProps> = ({ campaignId, campaign, configData }) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { getQueriesForAPI, getFilterQuery } = useQueryHelper();
  const { channels } = useSocialChannels();
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [loadingRows, setLoadingRows] = useState<Record<string, boolean>>({});
  const [adItemsCache, setAdItemsCache] = useState<Record<string, OffsiteAdItem[]>>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');

  const [adItemDrawerOpen, setAdItemDrawerOpen] = useState(false);
  const [selectedAdItemId, setSelectedAdItemId] = useState<string>('');
  const [selectedAdItemCampaignId, setSelectedAdItemCampaignId] = useState<string>('');
  const [selectedAdItemCampaignName, setSelectedAdItemCampaignName] = useState<string>('');

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'channelId' },
    { key: 'adTypeId', defaultValue: '' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'dspChannel' },
  ] as const);

  const filtersOptions = [
    {
      mode: 'single',
      options: SOCIAL_CAMPAIGN_STATUS,
      placeholder: 'Status',
      fallback: 'All',
      initialValue: getFilterQuery('status'),
      operationKey: 'status',
    },
    {
      mode: 'single',
      options:
        getUnifiedFieldsAndValues(configData, 'ad_type').map(item => ({
          label: item.label,
          value: typeof item.value === 'string' ? item.value.toUpperCase() : item.value,
        })) || [],
      placeholder: 'Ad Type',
      fallback: '',
      initialValue: getFilterQuery('adType'),
      operationKey: 'adType',
    },
    {
      mode: 'single',
      options:
        Array.from(new Set(channels.map(item => item.channelCode))).map(code => ({
          label: channels.find(c => c.channelCode === code)?.channelName || code,
          value: code,
        })) ?? [],
      placeholder: 'Channel',
      fallback: '',
      initialValue: getFilterQuery('channel'),
      operationKey: 'channel',
    },
  ];

  const {
    data: offsiteCampaigns,
    isLoading,
    isValidating,
    mutate: mutateCampaigns,
  } = useSWR(
    campaignId
      ? {
          key: 'offsite-campaigns',
          campaignId,
          filters: {
            search: filters.search,
            statusId: filters.statusId,
            channelId: filters.channelId,
            adTypeId: filters.adTypeId,
          },
          sort: `${filters.sortType}${filters.sortBy}`,
          pageNo: filters.pageNo,
          pageSize: filters.pageSize,
        }
      : null,
    async payload => {
      const apiFilters: any = {};

      if (payload.filters.search) {
        apiFilters.search = payload.filters.search;
      }

      if (payload.filters.statusId) {
        apiFilters.statuses = [payload.filters.statusId];
      }

      if (payload.filters.channelId) {
        apiFilters.channels = [payload.filters.channelId];
      }

      if (payload.filters.adTypeId) {
        apiFilters.adTypes = [payload.filters.adTypeId];
      }

      return socialCampaignService.getOffsiteCampaigns({
        campaignId: Number(payload.campaignId),
        page: Number(filters.pageNo) || 1,
        pageSize: Number(filters.pageSize) || 100,
        filters: Object.keys(apiFilters).length > 0 ? apiFilters : undefined,
        sort: `${filters.sortType}${filters.sortBy}`,
      });
    },
  );

  const fetchAdItems = useCallback(
    async (offsiteCampaignId: string) => {
      const response = await adItemService.getOffsiteAdItems({
        filters: {
          campaignLinkId: offsiteCampaignId,
        },
        page: 1,
        pageSize: 100,
      });
      return response?.content || [];
    },
    [adItemService],
  );

  const handleExpandRow = useCallback(
    async (row: Row<OffsiteCampaignWithAdItems>) => {
      const campaignId = row.original.id;

      if (!campaignId) return;

      if (!adItemsCache[campaignId]) {
        setLoadingRows(prev => {
          const newState = { ...prev, [campaignId]: true };
          return newState;
        });

        try {
          const adItems = await fetchAdItems(campaignId);
          setAdItemsCache(prev => {
            const newCache = { ...prev, [campaignId]: adItems.filter((item): item is OffsiteAdItem => item !== null) };
            return newCache;
          });

          setExpandedRows(prev => {
            const newState = { ...prev, [campaignId]: true };
            return newState;
          });
        } catch (error) {
          console.error('Error fetching ad items:', error);
        } finally {
          setLoadingRows(prev => {
            const newState = { ...prev, [campaignId]: false };
            return newState;
          });
        }
      } else {
        const isExpanding = !expandedRows[campaignId];
        setExpandedRows(prev => {
          const newState = { ...prev, [campaignId]: isExpanding };
          return newState;
        });
      }
    },
    [expandedRows, adItemsCache, fetchAdItems],
  );

  const handleChannelStatus = useCallback(
    async (row: OffsiteCampaign, status: string) => {
      try {
        await socialCampaignService.updateCampaignStatus({
          input: {
            channelCode: row?.dspChannel || '',
            id: row.dspId || '',
            status,
          },
        });

        mutateCampaigns();
      } catch (error) {
        console.error('Error updating campaign status:', error);
      }
    },
    [socialCampaignService, mutateCampaigns],
  );

  // Handle ad item status change
  const handleAdItemStatus = useCallback(
    async (row: OffsiteAdItem, status: string) => {
      try {
        await adItemService.updateOffsiteAdItemStatus({
          input: {
            id: row.dspId || '',
            channelCode: row.dspChannel || '',
            status,
          },
        });

        mutateCampaigns();

        const parentCampaignId = (row as any)._campaignId;
        if (parentCampaignId && expandedRows[parentCampaignId]) {
          const adItems = await fetchAdItems(parentCampaignId);
          setAdItemsCache(prev => ({
            ...prev,
            [parentCampaignId]: adItems.filter((item): item is OffsiteAdItem => item !== null),
          }));
        }
      } catch (error) {
        console.error('Error updating ad item status:', error);
      }
    },
    [adItemService, mutateCampaigns, expandedRows, fetchAdItems],
  );

  const handleOpenDrawer = useCallback((campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setDrawerOpen(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const handleOpenAdItemDrawer = useCallback((adItemId: string, campaignId?: string, campaignName?: string) => {
    setSelectedAdItemId(adItemId);
    setSelectedAdItemCampaignId(campaignId || '');
    setSelectedAdItemCampaignName(campaignName || '');
    setAdItemDrawerOpen(true);
  }, []);

  const handleCloseAdItemDrawer = useCallback(() => {
    setAdItemDrawerOpen(false);
  }, []);

  const handleAdItemCampaignClick = useCallback(
    (campaignId: string) => {
      handleCloseAdItemDrawer();
      handleOpenDrawer(campaignId);
    },
    [handleOpenDrawer, handleCloseAdItemDrawer],
  );

  const tableData = useMemo(() => {
    if (!offsiteCampaigns?.content) return [];

    const flattenedData: any[] = [];

    offsiteCampaigns.content.forEach(campaign => {
      const campaignId = campaign?.id || '';
      const isExpanded = expandedRows[campaignId];
      const isLoading = loadingRows[campaignId];
      const adItems = adItemsCache[campaignId] || [];

      // Add the campaign row
      flattenedData.push({
        ...campaign,
        isExpanded,
        isLoading,
        _isCampaign: true,
        _campaignId: campaignId,
      });

      if (isExpanded && adItems.length > 0) {
        adItems.forEach((adItem, index) => {
          flattenedData.push({
            ...adItem,
            _isAdItem: true,
            _isLastAdItem: index === adItems.length - 1,
            _campaignId: campaignId,
            _campaignName: campaign?.name || '',
          });
        });
      }
    });

    return flattenedData;
  }, [offsiteCampaigns, expandedRows, loadingRows, adItemsCache]);

  // Get columns configuration
  const columns = useMemo(
    () =>
      getChannelStatusColumns({
        handleChannelStatus,
        handleAdItemStatus,
        onExpandRow: handleExpandRow,
        onCampaignClick: handleOpenDrawer,
        onAdItemClick: handleOpenAdItemDrawer,
      }),
    [handleChannelStatus, handleAdItemStatus, handleExpandRow, handleOpenDrawer, handleOpenAdItemDrawer],
  );

  const totalCount = offsiteCampaigns?.totalCount || tableData.length;

  const getRowStyle = useCallback((row: any) => {
    if (row._isAdItem) {
      return { backgroundColor: '#F9FAFB' };
    }
    return undefined;
  }, []);

  return (
    <div className={styles.container}>
      <DynamicTableLayout
        searchEnabled
        searchPlaceholder="DSP Campaigns"
        filtersOptions={filtersOptions}
        filters={filters}
        columns={columns}
        data={tableData}
        totalCount={totalCount}
        loading={isLoading || isValidating}
        tableFallback={{
          title: 'No Campaigns Found',
          description: 'There are no offsite campaigns to display.',
        }}
        rowStyle={getRowStyle}
      />

      <CampaignOverviewDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        campaignId={selectedCampaignId}
        configData={configData}
        isActionable={
          ![OffsiteStatusType.Inactive, OffsiteStatusType.Completed].includes(campaign?.status as OffsiteStatusType)
        }
        onAdItemClick={(adItemId, campaignId, campaignName) => {
          handleCloseDrawer();
          handleOpenAdItemDrawer(adItemId, campaignId, campaignName);
        }}
      />

      <AdItemDrawer
        open={adItemDrawerOpen}
        onClose={handleCloseAdItemDrawer}
        adItemId={selectedAdItemId}
        campaignId={selectedAdItemCampaignId}
        campaignName={selectedAdItemCampaignName}
        onCampaignClick={handleAdItemCampaignClick}
        isActionable={
          ![OffsiteStatusType.Inactive, OffsiteStatusType.Completed].includes(campaign?.status as OffsiteStatusType)
        }
      />
    </div>
  );
};

export default ChannelStatusComponent;
