import React, { useMemo, useRef } from 'react';
import useSWR from 'swr';
import {
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { Wallet, WalletHistory, WalletKind } from 'types';
import WalletService from '@/services/wallet/wallet.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { SelectOption } from '@/types/common';
import useTransactionUserFilter from './hooks/use-transaction-user-filter.hook';
import {
  getWalletTransactionColumns,
  getWalletTransactionFilterGroups,
  getWalletTransactionFilterUpdates,
  getWalletTransactionFilterValue,
} from './helpers/wallet-transactions.helper';
import styles from './wallet-transactions.module.scss';

interface WalletTransactionsProps {
  walletInfo: Wallet;
}

const WalletTransactions = ({ walletInfo }: WalletTransactionsProps) => {
  const walletService = useMemo(() => new WalletService(), []);
  const tableRef = useRef<TableRef<WalletHistory>>(null);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getFilterQuery, updateMultipleFilterQueries, updateRegularQuery } = useQueryHelper();
  const { userFilterItem, usersList } = useTransactionUserFilter();
  const showActivityTypeFilter = walletInfo?.kind === WalletKind.Onsite;

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'userId', defaultValue: 'all' },
    { key: 'activityTypeId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const columns = useMemo(
    () =>
      getWalletTransactionColumns({
        onDownloadFile: fileUrl => walletService.triggerWalletDownloadBySignedURL({ fileId: fileUrl }),
      }),
    [walletService],
  );

  const { data: transactionData, isValidating } = useSWR(
    walletInfo?.id
      ? {
          key: 'getAllTransaction',
          filters,
          walletId: walletInfo.id,
          updatedAt: walletInfo.updatedAt,
        }
      : null,
    payload => {
      const { pageNo, pageSize, activityTypeId: activityType, sortType, sortBy, userId } = payload.filters;
      return walletService.getAllTransaction(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
          filters: {
            userId: userId === 'all' ? undefined : userId,
            walletId: payload.walletId,
            ...(activityType?.split(',').filter(Boolean).length && {
              activityTypes: activityType.split(',').filter(Boolean),
            }),
          },
        },
        { silent: true },
      );
    },
  );

  const handleFilterChange = (value: TableFilterValue) => {
    const currentUser = getFilterQuery('user') as SelectOption<string> | undefined;
    const updates = getWalletTransactionFilterUpdates({
      value,
      showActivityTypeFilter,
      usersList,
      currentUser: !Array.isArray(currentUser) ? currentUser : undefined,
    });
    updateMultipleFilterQueries(updates);
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'createdAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const filterGroups = useMemo(
    () =>
      getWalletTransactionFilterGroups({
        showActivityTypeFilter,
        userFilterItem,
      }),
    [showActivityTypeFilter, userFilterItem],
  );

  const filterValue = useMemo(
    () =>
      getWalletTransactionFilterValue({
        getFilterQuery,
        showActivityTypeFilter,
      }),
    [getFilterQuery, showActivityTypeFilter],
  );

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Transaction filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Transactions Found: ${totalCount}`}</Typography>}
        fixedColumns={{ left: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(transactionData?.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(transactionData?.content as WalletHistory[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default WalletTransactions;
