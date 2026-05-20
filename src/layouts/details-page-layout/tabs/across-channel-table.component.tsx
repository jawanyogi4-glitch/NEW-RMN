import React, { useMemo, useState, useCallback } from 'react';
import useSWR from 'swr';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { useQueryHelper } from '@/common/query-helper.hook';
import DynamicTableLayout from '@/layouts/details-page-layout/dynamic-table-layout';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { getChannelPerformanceColumns } from '../helper/table.helper';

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
  const { getQueriesForAPI } = useQueryHelper();
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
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
      const ids = [payload.campaignAdItemID];
      return socialCampaignService.OffsiteChannelListing(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.campaignAdItemID }),
          sortBy: `${filters.sortType}${filters.sortBy}`,
          startDate: filterStartDate,
          endDate: filterEndDate,
        } as any,
        { silent: true },
      );
    },
  );

  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const tableData = useMemo(() => {
    const raw = (offsiteListingData ?? []).filter((item): item is NonNullable<typeof item> => item !== null);
    const result: any[] = [];
    raw.forEach(item => {
      result.push({ ...item, isExpanded: !!expandedRows[item.channel] });
      if (expandedRows[item.channel]) {
        result.push({ _isExpandedEmpty: true, _parentId: item.channel, _parentData: item });
      }
    });
    if (raw.length > 0) {
      const sum = (key: string) => raw.reduce((acc, item) => acc + (Number((item as any)[key]) || 0), 0);
      result.push({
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
      });
    }
    return result;
  }, [offsiteListingData, expandedRows]);

  const columns = useMemo(
    () => getChannelPerformanceColumns({ expandedRows, onToggleExpand: handleToggleExpand }),
    [expandedRows, handleToggleExpand],
  );

  const getRowStyle = useCallback((row: any, _index: number, cell?: any): React.CSSProperties | undefined => {
    if (row._isTotalRow) {
      return { background: carterColors['grey-200'], fontWeight: 600, borderTop: "1px solid carterColors['grey-400']" };
    }
    if (!row._isExpandedEmpty) return undefined;
    const columnId = cell?.column?.id;
    if (columnId === 'expand') {
      return {
        position: 'sticky',
        left: 0,
        padding: '0',
        height: '130px',
        border: 'none',
        overflow: 'visible',
        zIndex: 10,
      };
    }
    return { width: '0px', minWidth: '0px', maxWidth: '0px', padding: '0', overflow: 'hidden', border: 'none', background: 'transparent', zIndex: 0 };
  }, []) as (item: any, index: number) => React.CSSProperties | undefined;

  const totalCount = useMemo(
    () => (offsiteListingData ?? []).filter((item): item is NonNullable<typeof item> => item !== null).length,
    [offsiteListingData],
  );
  return (
    <div className={styles.table_container}>
      <div className={styles.across_channel_heading}>
        <Typography variant="caption-regular" color={carterColors['text-500']}>
          All common metrics across channels — click a row to expand platform-specific metrics
        </Typography>
      </div>
      <DynamicTableLayout
        hideAction
        searchEnabled={false}
        searchPlaceholder=""
        filters={filters}
        columns={columns}
        data={tableData}
        totalCount={totalCount}
        tableFallback={{
          title: 'No Data Found',
        }}
        rowStyle={getRowStyle}
        fixedColumns={{ left: 2, right: 0 }}
        defaultSort={{ sortBy: 'label', sortType: '+' }}
      />
    </div>
  );
};

export default AcrossChannelTableComponent;
