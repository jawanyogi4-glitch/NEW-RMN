import React from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { ColumnToggle, DataTable, PriorityFilters } from 'shyftlabs-dsl';
import { SectionType, Wallet, WalletHistory, WalletKind } from 'types';
import WalletService from '@/services/wallet/wallet.service';
import { DATE_FORMAT, WalletHistoryTypeOptions } from '@/common/constants';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper, { getSortBy } from '@/common/data-table.helper';
import { transactionColumns } from '@/modules/wallet/helpers/transaction-column.helper';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from './wallet-tabs.module.scss';

interface TransactionProps {
  walletInfo: Wallet;
}

const WalletTransaction = ({ walletInfo }: TransactionProps) => {
  const router = useRouter();
  const walletService = new WalletService();
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getFilterQuery, updateFilterQuery, updateRegularQuery } = useQueryHelper();

  // Handler for downloading wallet files
  const handleWalletDownload = (fileUrl: string) => {
    walletService.triggerWalletDownloadBySignedURL({ fileId: fileUrl });
  };

  // Column definitions using the helper
  const columns = transactionColumns({
    onDownloadFile: handleWalletDownload,
    dateFormat: DATE_FORMAT.MM_D_YYYY_H_MM_A,
  });

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'userId', defaultValue: 'all' },
    { key: 'activityTypeId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  // Fetch transaction data
  const { data: transactionData, isValidating } = useSWR(
    {
      key: 'getAllTransaction',
      filters,
      ...(walletInfo as Wallet),
    },
    payload => {
      const { pageNo, pageSize, activityTypeId: activityType, sortType, sortBy, userId } = payload.filters;
      return walletService.getAllTransaction(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
          filters: {
            userId: userId === 'all' ? undefined : userId,
            walletId: walletInfo.id,
            ...(activityType?.split(',').length && {
              activityTypes: activityType?.split(','),
            }),
          },
        },
        { silent: true },
      );
    },
  );

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'user', mode: 'single' },
      { key: 'activityType', mode: 'multiple' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <UsersDropdown
            key={`user-${router.asPath}`}
            dropdownOptions={{
              mode: 'single',
              initialValue: getFilterQuery('user'),
              onChange: selected => updateFilterQuery('user', selected),
            }}
            filters={{
              section: SectionType.Wallet,
            }}
          />
          {walletInfo?.kind === WalletKind.Onsite && (
            <PriorityFilters
              key={`activityType-${router.asPath}`}
              placeholder="Activity Type"
              initialValue={getFilterQuery('activityType', 'multiple')}
              options={WalletHistoryTypeOptions}
              mode="multiple"
              onChange={selected => {
                updateFilterQuery('activityType', selected);
              }}
            />
          )}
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
          totalCount: Number(transactionData?.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(transactionData?.content as WalletHistory[]) || []}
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

export default WalletTransaction;
