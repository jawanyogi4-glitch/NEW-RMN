import React, { ChangeEventHandler, useCallback, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import {
  Button,
  Drawer,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  showSnackbar,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { StatusType, Wallet, WalletKind } from 'types';
import WalletService from '@/services/wallet/wallet.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import ManageFund from '@/modules/wallet-details/components/wallet-drawers/manage-fund/manage-fund.component';
import { InboxIcon } from '@/lib/icons';
import { showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import {
  getOnsiteWalletColumns,
  getOnsiteWalletFilterGroups,
  getOnsiteWalletFilterUpdates,
  getOnsiteWalletFilterValue,
} from '../../helper/onsite-wallet.helper';
import FundApprovalDrawer from '../../components/fund-approval-drawer/fund-approval-drawer.component';
import styles from './onsite-wallet-list.module.scss';

const OnsiteWalletList = () => {
  const router = useRouter();
  const tableRef = useRef<TableRef<Wallet>>(null);
  const walletService = useMemo(() => new WalletService(), []);
  const walletRef = useRef<Wallet | null>(null);
  const { isPublisher, permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateMultipleFilterQueries, updateRegularQuery } =
    useQueryHelper();
  const [drawerType, setDrawerType] = useState<'fund-manage' | 'fund-approval' | undefined>(undefined);
  const [loadAdvertiserData, setLoadAdvertiserData] = useState<boolean>(false);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'search' },
    { key: 'status', defaultValue: StatusType.Active },
    { key: 'walletTypeId' },
    { key: 'advertiserId' },
  ] as const);

  const onSuspendClick = (wallet: Wallet) => {
    showDialog({
      'data-testid': 'suspend-wallet-dialog',
      title: 'Suspend Wallet ?',
      description: `This action will suspend ${wallet.name} wallet.`,
      variant: 'danger',
      confirmButtonProps: {
        label: 'Yes, Suspend',
        onClick: () => {
          walletService
            .updateWalletStatus({ id: wallet.id, status: StatusType.Inactive })
            .then(() => {
              getAllWallets();
              showSnackbar({ message: 'Wallet Suspended Successfully', type: 'success' });
            })
            .catch(error => {
              logger.error(error);
            });
        },
      },
    });
  };

  const onEditWalletClick = (row: Wallet) => {
    router.push({
      pathname: ROUTES.WALLET.ADD_WALLET,
      query: { edit: true, id: row.id },
    });
  };

  const onManageFundClick = (row: Wallet) => {
    walletRef.current = row;
    setDrawerType('fund-manage');
  };

  const columns = getOnsiteWalletColumns({
    isPublisher,
    hasEditPermission: !permission?.WALLET.noAccess && !permission?.WALLET.viewAccess,
    onEditWalletClick,
    onManageFundClick,
    onSuspendClick,
  });

  const {
    data,
    isValidating,
    mutate: getAllWallets,
  } = useSWR(
    {
      key: 'get-all-onsite-wallets',
      filters,
    },
    payload => {
      const { pageNo, pageSize, search, status, walletTypeId: type, advertiserId } = payload.filters;
      return walletService.getAllTypedWallets(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            status,
            advertiserId,
            kinds: [WalletKind.Onsite],
            ...(type !== 'all' && { type }),
          },
          sort: getSortBy(columns, filters.sortType as string, filters.sortBy as string, 'createdAt'),
        },
        { silent: true },
      );
    },
  );

  const { data: requestData, mutate: getWalletsRequestCount } = useSWR(
    { key: 'unresolved-onsite-wallet-requests' },
    () =>
      isPublisher && permission?.WALLET.fullAccess
        ? walletService.getUnresolvedWalletRequests(
            {
              filters: {
                archived: false,
                kinds: [WalletKind.Onsite],
              },
            },
            { silent: true },
          )
        : undefined,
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
      getOnsiteWalletFilterUpdates({
        value,
        isPublisher,
      }),
    );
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
      getOnsiteWalletFilterGroups({
        isPublisher,
        advertiserList,
        advertiserTotalCount,
        isLoadingAdvertiser,
        onAdvertiserSearch: handleAdvertiserSearch,
        onAdvertiserOpen: () => setLoadAdvertiserData(true),
        onAdvertiserLoadMore: handleAdvertiserScroll,
      }),
    [
      isPublisher,
      advertiserList,
      advertiserTotalCount,
      isLoadingAdvertiser,
      handleAdvertiserSearch,
      handleAdvertiserScroll,
    ],
  );

  const filterValue = useMemo(
    () =>
      getOnsiteWalletFilterValue({
        getFilterQuery,
        isPublisher,
      }),
    [getFilterQuery, isPublisher],
  );

  const requestCount = requestData?.walletRequests?.totalCount || 0;
  const showFilters = filterGroups[0].filters.length > 0;
  const closeDrawer = () => setDrawerType(undefined);

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-wallet"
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
              triggerAriaLabel="Onsite wallet filters"
            />
          )}
          {isPublisher && permission?.WALLET.fullAccess && (
            <Button
              variant="secondary"
              size="small"
              startIcon={<InboxIcon />}
              badge={
                requestCount > 0
                  ? {
                      children: requestCount,
                      size: 'small',
                      status: 'brand',
                    }
                  : undefined
              }
              onClick={() => setDrawerType('fund-approval')}
            >
              Fund Approval
            </Button>
          )}
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Wallets Found: ${totalCount || '--'}`}</Typography>}
        fixedColumns={{ left: 1, right: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.wallets.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.wallets.content as Wallet[]) || []}
        onPaginationChange={handlePaginationChange}
      />

      <ManageFund
        open={drawerType === 'fund-manage'}
        onClose={closeDrawer}
        activeWallet={walletRef.current as Wallet}
        getAllWallets={getAllWallets}
      />

      <Drawer
        open={drawerType === 'fund-approval'}
        drawerWidth="lg"
        data-testid="fund-approval-drawer"
        header={{
          title: 'Fund Approval',
          onClose: closeDrawer,
        }}
      >
        <FundApprovalDrawer
          kinds={[WalletKind.Onsite]}
          handleRequestUpdate={() => {
            getAllWallets();
            getWalletsRequestCount();
          }}
        />
      </Drawer>
    </div>
  );
};

export default OnsiteWalletList;
