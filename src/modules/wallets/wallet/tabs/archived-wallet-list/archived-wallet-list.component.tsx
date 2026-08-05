import React, { ChangeEventHandler, useCallback, useMemo, useRef, useState } from 'react';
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
import WalletService from '@/services/wallet/wallet.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import {
  getArchivedWalletColumns,
  getArchivedWalletFilterGroups,
  getArchivedWalletFilterUpdates,
  getArchivedWalletFilterValue,
  getWalletKinds,
} from '../../helper/archived-wallet.helper';
import styles from './archived-wallet-list.module.scss';

const ArchivedWalletList = () => {
  const walletService = new WalletService();
  const tableRef = useRef<TableRef<Wallet>>(null);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateMultipleFilterQueries, updateRegularQuery } =
    useQueryHelper();
  const { isPublisher } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableOffsiteWallet } = useFeatureFlag();
  const canViewOffsiteWallets = enableOffsiteWallet && platformScope.offsite;
  const [loadAdvertiserData, setLoadAdvertiserData] = useState<boolean>(false);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'walletTypeId', defaultValue: 'all' },
    { key: 'walletKindId' },
    { key: 'advertiserId' },
    { key: 'sortBy', defaultValue: 'archivedAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const walletKinds = useMemo(
    () =>
      getWalletKinds({
        walletKindId: filters.walletKindId,
        platformScope,
        canViewOffsiteWallets,
      }),
    [filters.walletKindId, platformScope, canViewOffsiteWallets],
  );

  const columns = getArchivedWalletColumns({
    isPublisher,
  });

  const { data, isValidating } = useSWR(
    {
      key: 'get-archived-wallets',
      filters,
    },
    payload => {
      const { pageNo, pageSize, walletTypeId: type, advertiserId, search, sortBy, sortType } = payload.filters;
      return walletService.getAllTypedWallets(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            advertiserId,
            search,
            status: StatusType.Inactive,
            kinds: walletKinds,
            ...(type !== 'all' && { type }),
          },
          sort: getSortBy(columns, sortType as string, sortBy as string, 'archivedAt'),
        },
        { silent: true },
      );
    },
  );

  const {
    advertiserList,
    isLoading: isLoadingAdvertiser,
    totalCount: advertiserTotalCount,
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown({}, loadAdvertiserData);

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
    event => {
      const search = event.target.value.trim();
      if (search === (getRegularQuery('search') || '')) return;
      updateRegularQuery({ search });
    },
    [getRegularQuery, updateRegularQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(
      getArchivedWalletFilterUpdates({
        value,
        isPublisher,
        canViewOffsiteWallets,
        platformScope,
      }),
    );
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'archivedAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const filterGroups = useMemo(
    () =>
      getArchivedWalletFilterGroups({
        isPublisher,
        canViewOffsiteWallets,
        platformScope,
        advertiserList,
        advertiserTotalCount,
        isLoadingAdvertiser,
        onAdvertiserSearch: handleAdvertiserSearch,
        onAdvertiserOpen: () => setLoadAdvertiserData(true),
        onAdvertiserLoadMore: handleAdvertiserScroll,
      }),
    [
      isPublisher,
      canViewOffsiteWallets,
      platformScope,
      advertiserList,
      advertiserTotalCount,
      isLoadingAdvertiser,
      handleAdvertiserSearch,
      handleAdvertiserScroll,
    ],
  );

  const filterValue = useMemo(
    () =>
      getArchivedWalletFilterValue({
        getFilterQuery,
        isPublisher,
        canViewOffsiteWallets,
        platformScope,
      }),
    [getFilterQuery, isPublisher, canViewOffsiteWallets, platformScope],
  );

  const showFilters = filterGroups[0].filters.length > 0;

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-archived-wallet"
          placeholder="Search for Wallet"
          defaultValue={getRegularQuery('search')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          {showFilters && (
            <TableFilter
              groups={filterGroups}
              value={filterValue}
              onValueChange={handleFilterChange}
              triggerAriaLabel="Archived wallet filters"
            />
          )}
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Wallets Found: ${totalCount || '--'}`}</Typography>}
        fixedColumns={{ left: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.wallets.totalCount),
          sort: [{ id: filters.sortBy ?? 'archivedAt', desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.wallets.content as Wallet[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default ArchivedWalletList;
