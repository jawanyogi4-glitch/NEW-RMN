import React, { ChangeEventHandler, useCallback, useMemo, useRef } from 'react';
import useSWR from 'swr';
import {
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { StatusType, Wallet } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import {
  getUnifiedCampaignFilterGroups,
  getUnifiedCampaignFilterUpdates,
  getUnifiedCampaignFilterValue,
  getUnifiedCampaignForWalletColumns,
  mapUnifiedCampaignsToTableRows,
  type WalletUnifiedCampaignTableRow,
} from './helpers/unified-campaign-for-wallet.helper';
import styles from './unified-campaign-for-wallet.module.scss';

interface UnifiedCampaignForWalletComponentProps {
  wallet: Wallet;
}

const UnifiedCampaignForWalletComponent: React.FC<UnifiedCampaignForWalletComponentProps> = ({ wallet }) => {
  const tableRef = useRef<TableRef<WalletUnifiedCampaignTableRow>>(null);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, updateMultipleFilterQueries, updateRegularQuery } = useQueryHelper();
  const unifiedCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'channelCodesId' },
  ] as const);

  const columns = useMemo(() => getUnifiedCampaignForWalletColumns(), []);

  const { data: seatsData, isLoading: isLoadingChannels } = useSWR(
    { key: 'unified-campaign-wallet-channels' },
    () => dspChannelsService.getSeats({ filters: { isActive: true } }, { silent: true }),
    { revalidateOnFocus: false },
  );

  const channelOptions = useMemo(
    () =>
      (seatsData ?? [])
        .filter(seat => seat?.channelCode)
        .map(seat => ({
          label: seat?.channelName as string,
          value: seat?.channelCode as string,
        })),
    [seatsData],
  );

  const { data, isValidating } = useSWR(
    wallet?.id ? { key: 'unifiedCampaignsByWalletId', walletId: wallet.id, filters } : null,
    async payload => {
      const { pageNo, pageSize, search, statusId, channelCodesId } = payload.filters;
      const statuses = statusId?.split(',').filter(Boolean) as StatusType[] | undefined;

      const response = await unifiedCampaignService.getUnifiedCampaignsByWalletId(
        {
          walletId: payload.walletId,
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            ...(channelCodesId?.split(',').filter(Boolean).length && {
              channelCodes: channelCodesId.split(',').filter(Boolean),
            }),
            ...(statuses?.length && { statuses }),
          },
        },
        { silent: true },
      );

      return response?.getUnifiedCampaignsByWalletId;
    },
  );

  const tableData = useMemo(() => mapUnifiedCampaignsToTableRows(data?.content), [data?.content]);

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
    event => {
      const search = event.target.value.trim();
      if (search === (getRegularQuery('search') || '')) return;
      updateRegularQuery({ search });
    },
    [getRegularQuery, updateRegularQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getUnifiedCampaignFilterUpdates(value));
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
      },
      { resetPage: false },
    );
  };

  const filterGroups = useMemo(
    () =>
      getUnifiedCampaignFilterGroups({
        channelOptions,
        isLoadingChannels,
      }),
    [channelOptions, isLoadingChannels],
  );

  const filterValue = useMemo(() => getUnifiedCampaignFilterValue(getRegularQuery), [getRegularQuery]);

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-unified-campaign"
          placeholder="Search for Campaigns"
          defaultValue={getRegularQuery('search')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Campaign filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Campaigns Found: ${totalCount}`}</Typography>}
        fixedColumns={{ left: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount ?? 0),
          sort: [],
        }}
        loading={isValidating}
        data={tableData}
        getRowId={(row, index) =>
          row._isChannel ? `${row.channelCode ?? 'channel'}-${index}` : (row.id ?? String(index))
        }
        rowExpansion={{
          variant: 'subRows',
          getSubRows: row => row.subRows,
          enableRowExpansion: row => (row.original.subRows?.length ?? 0) > 0,
        }}
        fallback={{ title: 'No Campaigns Found' }}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default UnifiedCampaignForWalletComponent;
