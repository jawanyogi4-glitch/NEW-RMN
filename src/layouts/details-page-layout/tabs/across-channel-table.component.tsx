import React, { useMemo, useCallback } from 'react';
import useSWR from 'swr';
import { carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { useQueryHelper } from '@/common/query-helper.hook';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { getChannelPerformanceColumns } from '../helper/table.helper';
import ChannelPlatformMetrics from './channel-platform-metrics.component';

const AcrossChannelTableComponent = ({
  campaignAdItemID,
  filterStartDate,
  filterEndDate,
  activeFlow,
}: {
  campaignAdItemID: string;
  filterStartDate: string;
  filterEndDate: string;
  activeFlow: string;
}) => {
  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);

  const filters = getQueriesForAPI([
    { key: 'sortType', defaultValue: '' },
    { key: 'sortBy', defaultValue: '' },
  ] as const);

  const { data: offsiteListingData } = useSWR(
    {
      key: 'offsite-listing-performance',
      campaignAdItemID,
      filterStartDate,
      filterEndDate,
      activeFlow,
      filters,
    },
    payload => {
      return socialCampaignService.OffsiteChannelListing(
        {
          ...(payload.activeFlow === 'Campaign'
            ? { campaignIds: [payload.campaignAdItemID] }
            : { adItemId: payload.campaignAdItemID }),
          sortBy: `${filters.sortType}${filters.sortBy}`,
          startDate: filterStartDate,
          endDate: filterEndDate,
        } as any,
        { silent: true },
      );
    },
  );

  const columns = useMemo(() => getChannelPerformanceColumns(), []);

  const tableData = useMemo(() => {
    const raw = offsiteListingData ?? [];
    if (raw.length === 0) return raw;
    const sum = (key: string) => raw.reduce((acc, item) => acc + (Number((item as any)[key]) || 0), 0);
    return [
      ...raw,
      {
        _isTotalRow: true,
        channel: 'TOTAL',
        budget: sum('budget'),
        spend: sum('spend'),
        pacing: sum('pacing'),
        impressions: sum('impressions'),
        clicks: sum('clicks'),
        ctr: sum('ctr'),
        cpm: sum('cpm'),
        cpc: sum('cpc'),
        conversions: sum('conversions'),
        reach: sum('reach'),
        frequency: sum('frequency'),
        roas: sum('roas'),
      },
    ];
  }, [offsiteListingData]);

  const getRowStyle = useCallback((row: any): React.CSSProperties | undefined => {
    if (row._isTotalRow) return { background: carterColors['grey-200'], fontWeight: 600 };
    return undefined;
  }, []);

  return (
    <div className={styles.table_container}>
      <div className={styles.across_channel_heading}>
        <Typography variant="caption-regular" color={carterColors['text-500']}>
          All common metrics across channels — click a row to expand platform-specific metrics
        </Typography>
      </div>
      <DataTable
        columns={columns}
        data={tableData}
        fixedColumns={{ left: 1, right: 0 }}
        fallback={{ title: 'No Data Found' }}
        rowStyle={getRowStyle}
        enableRowExpansion={(row: any) => !row.original._isTotalRow && Boolean(row.original.channel)}
        hidePagination
        pagination={{
          pageNo: 1,
          pageSize: tableData.length,
          totalCount: tableData.length,
          sort: [{ id: filters.sortBy ?? 'channel', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={(_, __, sort) => {
          updateRegularQuery({ sortBy: sort?.[0]?.id, sortType: sort?.[0]?.desc ? '-' : '+' }, { resetPage: false });
        }}
      >
        {({ original }: { original: any }) => <ChannelPlatformMetrics metrics={original.platformMetrics ?? []} />}
      </DataTable>
    </div>
  );
};

export default AcrossChannelTableComponent;
