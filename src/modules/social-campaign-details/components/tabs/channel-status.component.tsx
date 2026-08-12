import React, { useMemo, useState, useCallback } from 'react';
import useSWR from 'swr';
import { Row } from '@tanstack/react-table';
import { ColumnToggle, DataTable, StatusChip, Typography } from 'shyftlabs-dsl';
import { OffsiteCampaign, OffsiteAdItem, OffsiteStatusType, UnifiedCampaign, ChannelCode } from 'types';
import { useQueryHelper } from '@/common/query-helper.hook';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import DynamicTableLayout from '@/layouts/details-page-layout/dynamic-table-layout';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { RequiresAttentionComponent } from '@/modules/social-dashboard/component/requires-attention/requires-attention.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { getChannelStatusColumns, OffsiteCampaignWithAdItems } from '../../helpers/channel-status.helper';
import { getOffsiteErrorsColumns } from '../../helpers/channels.helper';
import CampaignOverviewDrawer from '../campaign-overview-drawer.component';
import AdItemDrawer from '../ad-item-drawer.component';
import styles from '../../styles/channel-status.module.scss';

interface ChannelStatusComponentProps {
  campaignId?: string;
  configData?: any;
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
}

const ChannelStatusComponent: React.FC<ChannelStatusComponentProps> = ({
  campaignId,
  campaign,
  configData,
  filteringDSPChannelCode,
}) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { getQueriesForAPI, getFilterQuery, updateRegularQuery } = useQueryHelper();
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [loadingRows, setLoadingRows] = useState<Record<string, boolean>>({});
  const [adItemsCache, setAdItemsCache] = useState<Record<string, OffsiteAdItem[]>>({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');

  const [adItemDrawerOpen, setAdItemDrawerOpen] = useState(false);
  const [selectedAdItemId, setSelectedAdItemId] = useState<string>('');
  const [selectedAdItemCampaignId, setSelectedAdItemCampaignId] = useState<string>('');
  const [selectedAdItemCampaignName, setSelectedAdItemCampaignName] = useState<string>('');
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'adTypeId', defaultValue: '' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'dspChannel' },
  ] as const);

  const errorsFilters = getQueriesForAPI([
    { key: 'errorsPageNo', defaultValue: 1 },
    { key: 'errorsPageSize', defaultValue: 10 },
    { key: 'errorsSortType', defaultValue: '-' },
    { key: 'errorsSortBy', defaultValue: 'occurredAt' },
  ] as const);

  const filtersOptions = [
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
            channelId: filteringDSPChannelCode,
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

      return socialCampaignService.getOffsiteCampaigns(
        {
          campaignId: Number(payload.campaignId),
          page: Number(filters.pageNo) || 1,
          pageSize: Number(filters.pageSize) || 100,
          filters: Object.keys(apiFilters).length > 0 ? apiFilters : undefined,
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );

  const { data: errorsList } = useSWR(
    campaignId && errorsFilters ? { key: 'social-campaign-errors', errorsFilters, campaignId } : null,
    async payload => {
      const { errorsPageNo, errorsPageSize, errorsSortType, errorsSortBy } = payload.errorsFilters;
      return payload.campaignId
        ? socialCampaignService.getOffsiteErrors(
            {
              unifiedCampaignId: Number(payload.campaignId),
              page: Number(errorsPageNo),
              pageSize: Number(errorsPageSize),
              sort: `${errorsSortType}${errorsSortBy}`,
            },
            { silent: true },
          )
        : undefined;
    },
  );

  const fetchAdItems = useCallback(
    async (offsiteCampaignId: string) => {
      const response = await adItemService.getOffsiteAdItems(
        {
          filters: {
            campaignLinkId: offsiteCampaignId,
          },
          page: 1,
          pageSize: 100,
        },
        { silent: true },
      );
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

  const errorColumns = useMemo(() => getOffsiteErrorsColumns(), []);
  const totalErrors = errorsList?.totalCount || 0;
  const totalCount = offsiteCampaigns?.totalCount || tableData.length;

  const getRowStyle = useCallback((row: any) => {
    if (row._isAdItem) {
      return { backgroundColor: '#F9FAFB' };
    }
    return undefined;
  }, []);

  const hasActiveChannelFilters = Boolean(filters.search || filters.adTypeId);

  const channelStatusFallback = useMemo(
    () => ({
      title: hasActiveChannelFilters ? 'No matching campaigns' : 'No Campaigns Found',
      description: hasActiveChannelFilters
        ? 'Try adjusting your search or filters to see campaigns for this channel.'
        : 'No DSP campaigns are linked to this unified campaign yet.',
    }),
    [hasActiveChannelFilters],
  );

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
        tableFallback={channelStatusFallback}
        rowStyle={getRowStyle}
        defaultSort={{ sortBy: 'dspChannel', sortType: '+' }}
        channelMsg="Auto Syncs Every 1 Hour"
      />

      <CampaignOverviewDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        campaignId={selectedCampaignId}
        unifiedCampaignId={campaignId}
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
        unifiedCampaignId={campaignId}
        campaignName={selectedAdItemCampaignName}
        onCampaignClick={handleAdItemCampaignClick}
        isActionable={
          ![OffsiteStatusType.Inactive, OffsiteStatusType.Completed].includes(campaign?.status as OffsiteStatusType)
        }
      />
      <div className={styles.errors_wrapper}>
        <div className={styles.errors_heading}>
          <Typography variant="body-large-semibold">Action Required</Typography>
        </div>
        {totalErrors > 0 ? (
          <div className={styles.errors_section}>
            <div className={styles.errors_header}>
              <div className={styles.errors_header_heading}>
                <Typography variant="body-large-semibold">Errors</Typography>
                <StatusChip label={`${totalErrors} Errors`} variant="deleted" />
              </div>
              <ColumnToggle
                columns={errorColumns}
                enableColumnHiding={enableColumnHiding}
                columnVisibility={columnVisibility}
                onColumnVisibilityChange={handleColumnVisibilityChange}
                fixedColumns={{ left: 1, right: 0 }}
              />
            </div>

            <DataTable
              columns={errorColumns as any}
              columnVisibility={columnVisibility}
              enableColumnHiding={enableColumnHiding}
              onColumnVisibilityChange={handleColumnVisibilityChange}
              hideFoundInfo
              fixedColumns={{ left: 1, right: 0 }}
              data={(errorsList?.content ?? []).filter((item): item is NonNullable<typeof item> => item !== null)}
              pagination={{
                pageNo: Number(errorsFilters.errorsPageNo),
                pageSize: Number(errorsFilters.errorsPageSize),
                totalCount: totalErrors,
              }}
              onPaginationChange={(pageNo, pageSize) => {
                updateRegularQuery(
                  {
                    errorsPageNo: pageNo,
                    errorsPageSize: pageSize,
                  },
                  { resetPage: false },
                );
              }}
            />
          </div>
        ) : (
          <div className={styles.no_errors_section}>
            <RequiresAttentionComponent
              status="good"
              message="Everything Looks Good! No Issues Found."
              startDate={null}
              endDate={null}
              showLabel={false}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ChannelStatusComponent;
