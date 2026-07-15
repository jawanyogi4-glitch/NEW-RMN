import { Button, ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { useMemo, useRef, useState } from 'react';
import { StatusType, Wallet, WalletKind } from 'types';
import useSWR from 'swr';
import useUser from '@/contexts/user-data/user-data.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { WALLET_TYPE_OPTIONS } from '@/common/picker-options';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import WalletService from '@/services/wallet/wallet.service';
import ROUTES from '@/common/routes';
import { Drawer } from '@/lib/material-ui';
import ManageFund from '@/modules/wallet-details/components/wallet-drawers/manage-fund/manage-fund.component';
import { createFilterManager } from '@/common/helpers/filter-helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import IconBadge from '@/layouts/internal-layout/deprecated_topbar/components/icon-badge/icon-badge.component';
import { InboxIcon } from '@/lib/icons';
import { showAlert, showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import styles from '../styles/offsite-wallet-list.module.scss';
import { getOffsiteWalletColumns } from '../helpers/offsite-wallet-column.helper';
import FundApproval from './fund-approval/fund-approval.component';

const OffsiteWalletList = () => {
  const router = useRouter();
  const { getQueriesForAPI, getRegularQuery, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { isPublisher, permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const walletService = useMemo(() => new WalletService(), []);
  const walletRef = useRef<Wallet | null>(null);
  const [drawerType, setDrawerType] = useState<'fund-manage' | 'fund-approval' | undefined>(undefined);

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

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'walletType', mode: 'single' },
      { key: 'advertiser', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const {
    advertiserList,
    isLoading: isLoadingAdvertiser,
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown({}, isDropdownOpen);

  const onSuspendClick = (wallet: Wallet) => {
    showDialog({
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
              showAlert({ title: 'Wallet Suspended Successfully', variant: 'success' });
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

  const columns = getOffsiteWalletColumns({
    isPublisher,
    hasEditPermission: !permission?.WALLET.noAccess && !permission?.WALLET.viewAccess,
    onEditWalletClick,
    onManageFundClick,
    onSuspendClick,
  });

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllWallets,
  } = useSWR(
    {
      key: 'get-all-offsite-wallets',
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
            kinds: [WalletKind.Offsite],
            ...(type !== 'all' && { type }),
          },
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );

  const { data: requestData, mutate: getWalletsRequestCount } = useSWR({ key: 'unresolved-wallet-requests' }, () =>
    isPublisher && permission?.WALLET.fullAccess
      ? walletService.getUnresolvedWalletRequests(
          {
            filters: {
              archived: false,
              kinds: [WalletKind.Offsite],
            },
          },
          { silent: true },
        )
      : undefined,
  );

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0].id,
        sortType: sort?.[0].desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const clearAllFilters = filterManager.createClearAllFilters(
    ['tab'], // no parameters to preserve
    {
      pageNo: 1,
      pageSize: 10,
      sortBy: 'createdAt',
      sortType: '-',
      status: StatusType.Active,
    },
    [],
  );

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-wallet"
            data-testid="search-wallet"
            placeholder="Search for Wallet"
            initialValue={getRegularQuery('search')}
            debounceTime={1000}
            onSearch={search => updateRegularQuery({ search })}
          />
          {isPublisher && (
            <>
              <PriorityFilters
                key={`type-${router.asPath}`}
                placeholder="Wallet Types"
                initialValue={getFilterQuery('walletType')}
                options={WALLET_TYPE_OPTIONS}
                mode="single"
                onChange={selected => updateFilterQuery('walletType', selected)}
              />
              <PriorityFilters
                key={`advertiser-${router.asPath}`}
                placeholder="Select Advertiser"
                initialValue={getFilterQuery('advertiser')}
                loading={isLoadingAdvertiser}
                mode="single"
                options={advertiserList}
                isOptionEqualToValue={(opt, value) => opt.value === value?.value}
                onFocus={() => setIsDropdownOpen(true)}
                onBlur={() => setIsDropdownOpen(false)}
                onSearch={handleAdvertiserSearch}
                onScroll={handleAdvertiserScroll}
                onChange={selected => updateFilterQuery('advertiser', selected)}
              />
            </>
          )}
        </div>

        <div className={styles.end_controls}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}{' '}
          {isPublisher && permission?.WALLET.fullAccess && (
            <IconBadge
              badgeProps={{ variant: 'primary' }}
              buttonProps={{ padding: '0px' }}
              onClick={() => setDrawerType('fund-approval')}
              count={requestData?.walletRequests?.totalCount || 0}
            >
              <Button
                label="Fund Approval"
                variant="tertiary"
                icon={<InboxIcon />}
                onClick={() => setDrawerType('fund-approval')}
              />
            </IconBadge>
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
          totalCount: Number(data?.wallets.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isLoading || isValidating}
        data={(data?.wallets.content as Wallet[]) || []}
        onPaginationChange={handlePaginationChange}
      />

      <Drawer
        open={drawerType === 'fund-manage'}
        onClose={() => setDrawerType(undefined)}
        sx={{
          '& .MuiDrawer-paper': {
            marginTop: '15px',
            marginBottom: '15px',
            marginRight: '15px',
            height: 'calc(100% - 30px)',
            borderRadius: '12px',
            overflow: 'hidden',
          },
        }}
        anchor="right"
      >
        <div
          style={{
            height: '100%',
            overflowY: 'auto',
          }}
        >
          <ManageFund
            onCloseClick={() => setDrawerType(undefined)}
            activeWallet={walletRef.current as Wallet}
            getAllWallets={getAllWallets}
          />
        </div>
      </Drawer>

      <Drawer open={drawerType === 'fund-approval'} onClose={() => setDrawerType(undefined)} anchor="right">
        <FundApproval
          handleDrawerClose={() => setDrawerType(undefined)}
          kinds={[WalletKind.Offsite]}
          handleRequestUpdate={() => {
            getAllWallets();
            getWalletsRequestCount();
          }}
        />
      </Drawer>
    </div>
  );
};

export default OffsiteWalletList;
