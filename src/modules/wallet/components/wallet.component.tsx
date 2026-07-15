import { useRouter } from 'next/router';
import useSWR from 'swr';
import React, { useMemo, useState } from 'react';
import { StatusType, Wallet, WalletKind } from 'types';
import { Button, ColumnToggle, DataTable, SearchInput, PriorityFilters } from 'shyftlabs-dsl';
import { Drawer } from '@/lib/material-ui';
import { AlertCircleIcon, InboxIcon } from '@/lib/icons';
import WalletService from '@/services/wallet/wallet.service';
import ManageFund from '@/modules/wallet-details/components/wallet-drawers/manage-fund/manage-fund.component';
import { colors } from '@/lib/material-ui/theme';
import logger from '@/common/logger';
import useDialog from '@/contexts/dialog/dialog.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import ROUTES from '@/common/routes';
import { WALLET_TYPE_OPTIONS } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import IconBadge from '@/layouts/internal-layout/deprecated_topbar/components/icon-badge/icon-badge.component';
import styles from '../styles/wallet-comp.module.scss';
import { getWalletListColumns } from '../helpers/wallet-column.helper';
import FundApproval from './fund-approval/fund-approval.component';

const WalletComponent: React.FC = () => {
  const router = useRouter();
  const { showDialog } = useDialog();
  const { enableColumnHiding } = useConfigs();
  const { permission, isPublisher } = useUser();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();
  const walletService = useMemo(() => new WalletService(), []);

  const [drawerType, setDrawerType] = useState<'fund-approval' | 'fund-manage' | undefined>(undefined);
  const [activeWallet, setActiveWallet] = useState<Wallet>();
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);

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

  const {
    advertiserList,
    isLoading: isLoadingAdvertiser,
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown({}, isDropdownOpen);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllWallets,
  } = useSWR(
    {
      key: 'getAllWallets',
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
            ...(type !== 'all' && { type }),
          },
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );
  // To fetch total count of unresolved wallet request
  const { data: requestData, mutate: getWalletsRequestCount } = useSWR({ key: 'unresolved-wallet-requests' }, () =>
    isPublisher && permission?.WALLET.fullAccess
      ? walletService.getUnresolvedWalletRequests(
          {
            filters: {
              kinds: [WalletKind.Onsite],
              archived: false,
            },
          },
          { silent: true },
        )
      : undefined,
  );

  const onSuspendClick = (wallet: Wallet) => {
    showDialog({
      testId: 'suspend-wallet-dialog',
      title: 'Suspend Wallet ?',
      titleProps: {
        icon: <AlertCircleIcon color={colors.red400} />,
      },
      message: `This action will suspend ${wallet.name} wallet.`,
      confirmBtnProps: {
        text: 'Yes, Suspend',
        color: 'error',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        walletService
          .updateWalletStatus({ id: wallet.id, status: StatusType.Inactive })
          .then(() => {
            getAllWallets();
          })
          .catch(err => {
            logger.error(err);
          });
      },
      rejectHandler: () => {},
    });
  };

  const onManageFundClick = (row: Wallet) => {
    setActiveWallet(row);
    setDrawerType('fund-manage');
  };

  const onEditWalletClick = (row: Wallet) => {
    router.push({
      pathname: ROUTES.WALLET.ADD_WALLET,
      query: { edit: true, id: row.id },
    });
  };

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
  const clearAllFilters = filterManager.createClearAllFilters(
    [], // no parameters to preserve
    {
      pageNo: 1,
      pageSize: 10,
      sortBy: 'createdAt',
      sortType: '-',
      status: StatusType.Active,
    },
    [],
  );

  const columns = getWalletListColumns({
    isPublisher,
    hasEditPermission: !permission?.WALLET.noAccess && !permission?.WALLET.viewAccess,
    onSuspendClick,
    onManageFundClick,
    onEditWalletClick,
    enableColumnHiding: enableColumnHiding,
  });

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
          )}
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

      <Drawer open={drawerType === 'fund-approval'} onClose={() => setDrawerType(undefined)} anchor="right">
        <FundApproval
          handleDrawerClose={() => setDrawerType(undefined)}
          kinds={[WalletKind.Onsite]}
          handleRequestUpdate={() => {
            getAllWallets();
            getWalletsRequestCount();
          }}
        />
      </Drawer>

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
            activeWallet={activeWallet as Wallet}
            getAllWallets={getAllWallets}
          />
        </div>
      </Drawer>
    </div>
  );
};

export default WalletComponent;
