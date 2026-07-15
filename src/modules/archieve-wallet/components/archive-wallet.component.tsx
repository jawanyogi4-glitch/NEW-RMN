import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { StatusType, Wallet, WalletKind } from 'types';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import WalletService from '@/services/wallet/wallet.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { archivedWalletColumn } from '@/modules/wallet/helpers/archive-wallet-column.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper, { getSortBy } from '@/common/data-table.helper';
import { WALLET_KIND_OPTIONS, WALLET_TYPE_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../styles/archive-wallet.module.scss';

const ArchiveWallet = () => {
  const router = useRouter();
  const walletService = new WalletService();
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateFilterQuery, updateRegularQuery } = useQueryHelper();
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

  const walletKinds = useMemo(() => {
    if (platformScope.both) {
      if (!canViewOffsiteWallets) {
        return [WalletKind.Onsite];
      }
      return filters.walletKindId ? [filters.walletKindId as WalletKind] : [WalletKind.Onsite, WalletKind.Offsite];
    }
    if (platformScope.onsite) {
      return [WalletKind.Onsite];
    }
    return canViewOffsiteWallets ? [WalletKind.Offsite] : [WalletKind.Onsite];
  }, [filters.walletKindId, platformScope, canViewOffsiteWallets]);

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      ...(platformScope.both && canViewOffsiteWallets ? [{ key: 'walletKind', mode: 'single' as const }] : []),
      { key: 'walletType', mode: 'single' },
      { key: 'advertiser', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const columns = archivedWalletColumn({
    isPublisher,
  });

  const { data, isValidating } = useSWR(
    {
      key: 'getAllWallets',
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
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown({}, loadAdvertiserData);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-archived-wallet"
            data-testid="search-archived-wallet"
            placeholder="Search for Wallet"
            initialValue={getRegularQuery('search')}
            onSearch={search => updateRegularQuery({ search })}
          />
          {platformScope.both && canViewOffsiteWallets && (
            <PriorityFilters
              key={`kind-${router.asPath}`}
              initialValue={getFilterQuery('walletKind')}
              options={WALLET_KIND_OPTIONS}
              mode="single"
              placeholder="Wallet Destination"
              onChange={selected => updateFilterQuery('walletKind', selected)}
            />
          )}
          {isPublisher && (
            <>
              <PriorityFilters
                key={`type-${router.asPath}`}
                initialValue={getFilterQuery('walletType')}
                options={WALLET_TYPE_OPTIONS}
                mode="single"
                placeholder="Wallet Types"
                onChange={selected => updateFilterQuery('walletType', selected)}
              />
              <PriorityFilters
                key={`advertiser-${router.asPath}`}
                placeholder="Select Advertiser"
                initialValue={getFilterQuery('advertiser')}
                loading={isLoadingAdvertiser}
                mode="single"
                options={advertiserList}
                onFocus={() => setLoadAdvertiserData(true)}
                onBlur={() => setLoadAdvertiserData(false)}
                onSearch={handleAdvertiserSearch}
                onScroll={handleAdvertiserScroll}
                onChange={selected => updateFilterQuery('advertiser', selected)}
              />
            </>
          )}
        </div>

        <div className={styles.actions}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          <ClearAllFilter isVisible={filterManager.hasAnySelections()} onClick={clearAllFilters} />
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
          totalCount: Number(data?.wallets.totalCount),
          sort: [{ id: filters.sortBy ?? 'name', desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.wallets.content as Wallet[]) || []}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0].id,
              sortType: sort?.[0].desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
    </div>
  );
};

export default ArchiveWallet;
