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
import { AdItem } from 'types';
import { useRouter } from 'next/router';
import AdItemService from '@/services/ad-item/ad-item.service';
import { STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getStatusWithLiveFilter } from '@/modules/campaign/helpers/campaign-navigation.helper';
import {
  STATUS_FILTER_ID,
  getWalletAdItemColumns,
  getWalletAdItemFilterGroups,
  getWalletAdItemFilterValue,
} from './helpers/wallet-ad-item.helper';
import styles from './wallet-ad-item.module.scss';

const WalletAdItem = () => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const router = useRouter();
  const walletId = router.query.id as string;
  const tableRef = useRef<TableRef<AdItem>>(null);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'updatedAt' },
  ] as const);

  const columns = useMemo(() => getWalletAdItemColumns(), []);

  const { data, isValidating } = useSWR(
    walletId
      ? {
          key: 'getAllAddItemsByWalletId',
          filters,
          walletId,
        }
      : null,
    payload => {
      const { pageNo, pageSize, statusId: status, search, sortType, sortBy } = payload.filters;
      return adItemService.getAdItems(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'updatedAt'),
          filters: {
            ...(status && status !== 'all' && {
              ...getStatusWithLiveFilter(status as any),
            }),
            walletId: payload.walletId,
            ...(search && { search }),
          },
        },
        { silent: true },
      );
    },
  );

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
    event => {
      const search = event.target.value.trim();
      if (search === (getRegularQuery('search') || '')) return;
      updateRegularQuery({ search });
    },
    [getRegularQuery, updateRegularQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    const selectedValue = value[STATUS_FILTER_ID]?.[0];
    const selectedOption = STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW.find(option => option.value === selectedValue);
    updateFilterQuery(
      STATUS_FILTER_ID,
      selectedOption && selectedOption.value !== 'all'
        ? { label: selectedOption.label, value: selectedOption.value }
        : [],
    );
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'updatedAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const filterGroups = useMemo(() => getWalletAdItemFilterGroups(), []);
  const filterValue = useMemo(() => getWalletAdItemFilterValue(getFilterQuery), [getFilterQuery]);

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-ad-item"
          placeholder="Search for Ad Item"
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
            triggerAriaLabel="Ad item filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Ad Items Found: ${totalCount}`}</Typography>}
        fixedColumns={{ left: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.adItems?.totalCount ?? 0),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.data?.adItems?.content as AdItem[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default WalletAdItem;
