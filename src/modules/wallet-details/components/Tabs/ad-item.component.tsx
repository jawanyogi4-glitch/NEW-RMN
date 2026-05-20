import React from 'react';
import useSWR from 'swr';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { AdItem } from 'types';
import AdItemService from '@/services/ad-item/ad-item.service';
import { STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { walletAdItemColumns } from '@/modules/wallet/helpers/wallet-ad-items-column.helper';
import { getStatusWithLiveFilter } from '@/modules/campaign/helpers/campaign-navigation.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from './wallet-tabs.module.scss';

const WalletAddItems = () => {
  const adItemService = new AdItemService();
  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const walletId = router.query.id as string;
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();

  const columns = walletAdItemColumns();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'updatedAt' },
  ] as const);

  const { data, isValidating } = useSWR(
    {
      key: 'getAllAddItemsByWalletId',
      filters,
      walletId,
    },
    payload => {
      const { pageNo, pageSize, statusId: status, search, sortType, sortBy } = payload.filters;
      return adItemService.getAdItems(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'updatedAt'),
          filters: {
            ...(status !== 'all' && {
              ...getStatusWithLiveFilter(status as any),
            }),
            walletId: payload.walletId,
            search,
          },
        },
        { silent: true },
      );
    },
  );

  const filterManager = createFilterManager(
    getFilterQuery,
    [{ key: 'status', mode: 'single' }],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-ad-item"
            data-testid="search-ad-item"
            placeholder="Search for Ad Item"
            initialValue={getRegularQuery('search')}
            debounceTime={1000}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW}
            mode="single"
            onChange={selected => updateFilterQuery('status', selected)}
          />
        </div>
        <div className={styles.actions}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>
      <DataTable
        columns={columns}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.adItems.totalCount),
        }}
        fixedColumns={{ left: 1, right: 0 }}
        loading={isValidating}
        data={(data?.data?.adItems.content as AdItem[]) || []}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0]?.id,
              sortType: sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
    </div>
  );
};

export default WalletAddItems;
