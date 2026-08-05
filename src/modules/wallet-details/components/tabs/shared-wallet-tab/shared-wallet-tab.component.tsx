import React, { ChangeEventHandler, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import {
  Button,
  Drawer,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  carterColors,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { Maybe, SectionType, SharedWallet, StatusType, Wallet } from 'types';
import { PARTIAL_STATUS_OPTIONS } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import { truncateString } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import WalletService from '@/services/wallet/wallet.service';
import { showCarterDialog } from '@/redux/actions';
import { AlertCircleIcon, CheckIcon, WalletIcon } from '@/lib/icons';
import {
  STATUS_FILTER_ID,
  VisibleDialogType,
  getSharedWalletFilterGroups,
  getSharedWalletFilterValue,
  getSharedWalletTableColumns,
} from './helpers/shared-wallet-table.helper';
import SharedWalletFormDialog from './shared-wallet-form-dialog/shared-wallet-form-dialog.component';
import SharedWalletDetailsDrawer from './shared-wallet-details-drawer/shared-wallet-details-drawer.component';
import styles from './shared-wallet-tab.module.scss';

interface ISharedWalletTab {
  walletInfo: Maybe<Wallet>;
}

type SharedWalletStatusContentProps = {
  message: string;
};

const SharedWalletStatusContent = ({ message }: SharedWalletStatusContentProps) => (
  <Typography variant="body-default" color={carterColors['text-secondary']}>
    {message}
  </Typography>
);

const SharedWalletTab = ({ walletInfo }: ISharedWalletTab) => {
  const router = useRouter();
  const walletId = router?.query?.id as string;
  const sharedWalletIdFromQuery = router?.query?.sharedWalletId as string;
  const tableRef = useRef<TableRef<SharedWallet>>(null);
  const selectedSharedWalletId = useRef<string | undefined>(undefined);
  const walletService = useMemo(() => new WalletService(), []);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();
  const [visibleDialogType, setVisibleDialogType] = useState<VisibleDialogType | undefined>(undefined);

  const isEditAllowed = !!walletInfo?.isEditAllowed && walletInfo?.status !== StatusType.Inactive;
  const isCreateNewButtonVisible = isEditAllowed;

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search', defaultValue: '' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'updatedAt' },
  ] as const);

  useEffect(() => {
    if (sharedWalletIdFromQuery) {
      selectedSharedWalletId.current = sharedWalletIdFromQuery;
      setVisibleDialogType(VisibleDialogType.Details);
    }
  }, [sharedWalletIdFromQuery]);

  const {
    data,
    isValidating,
    mutate: getAllSharedWallets,
  } = useSWR(
    {
      key: 'shared-wallet-list',
      filters,
      walletId,
    },
    payload => {
      const { pageNo, pageSize, search, statusId: status, sortType, sortBy } = payload.filters;
      return walletService.getSharedWallets(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(sortType as string, sortBy as string),
          filters: {
            walletId: payload.walletId,
            section: SectionType.Wallet,
            ...(search && { search }),
            ...(status !== 'all' && { status }),
          },
        },
        { silent: true },
      );
    },
  );

  const handleWalletNameClick = (row: SharedWallet) => {
    selectedSharedWalletId.current = row.id as string;
    setVisibleDialogType(VisibleDialogType.Details);
  };

  const handleWalletEditClick = (row: SharedWallet, mode: 'enable' | 'edit' = 'edit') => {
    selectedSharedWalletId.current = row.id as string;
    setVisibleDialogType(mode === 'enable' ? VisibleDialogType.Enable : VisibleDialogType.Edit);
  };

  const handleWalletStatusChange = (row: SharedWallet) => {
    const isActive = row.status === StatusType.Active;
    showCarterDialog({
      title: isActive ? 'Disable Shared Wallet ?' : 'Enable Shared Wallet',
      variant: isActive ? 'error' : 'neutral',
      icon: isActive ? <AlertCircleIcon /> : <CheckIcon />,
      Content: SharedWalletStatusContent,
      contentProps: {
        message: `This action will ${isActive ? 'disable' : 'enable'} ${truncateString(row.name)} shared wallet.`,
      },
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        {
          id: 'confirm-status-change',
          children: isActive ? 'Yes, Disable' : 'Yes, Enable',
          variant: 'primary',
          color: isActive ? 'negative' : undefined,
          onClick: () => {
            if (!isActive) {
              handleWalletEditClick(row, 'enable');
              return;
            }
            walletService
              .updateSharedWalletStatus({
                id: row.id as string,
                status: StatusType.Inactive,
                sectionType: SectionType.Wallet,
              })
              .then(() => getAllSharedWallets());
          },
        },
      ],
    });
  };

  const columns = getSharedWalletTableColumns({
    isEditAllowed,
    handlers: {
      handleWalletNameClick,
      handleWalletEditClick,
      handleWalletStatusChange,
    },
  });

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
    const selectedOption = PARTIAL_STATUS_OPTIONS.find(option => option.value === selectedValue);
    updateFilterQuery(
      STATUS_FILTER_ID,
      selectedOption ? { label: selectedOption.label, value: selectedOption.value } : [],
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

  const handleDialogClose = () => {
    setVisibleDialogType(undefined);
    selectedSharedWalletId.current = undefined;
    if (sharedWalletIdFromQuery) {
      const newQueries = new URLSearchParams(router.query as Record<string, string>);
      newQueries.delete('sharedWalletId');
      router.replace({ pathname: router.pathname, query: Object.fromEntries(newQueries.entries()) });
    }
  };

  const handleDialogApply = () => {
    handleDialogClose();
    getAllSharedWallets();
  };

  const filterGroups = useMemo(() => getSharedWalletFilterGroups(), []);
  const filterValue = useMemo(() => getSharedWalletFilterValue(getFilterQuery), [getFilterQuery]);

  let createSharedWalletMode: 'edit' | 'enable' | undefined;
  if (visibleDialogType === VisibleDialogType.Edit) {
    createSharedWalletMode = 'edit';
  } else if (visibleDialogType === VisibleDialogType.Enable) {
    createSharedWalletMode = 'enable';
  }

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-shared-wallets"
          placeholder="Search for Shared Wallets"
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
            triggerAriaLabel="Shared wallet filters"
          />
          {isCreateNewButtonVisible && (
            <Button
              variant="secondary"
              startIcon={<WalletIcon />}
              size="small"
              onClick={() => setVisibleDialogType(VisibleDialogType.Create)}
            >
              Create New Shared Wallet
            </Button>
          )}
        </div>
      </div>

      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Shared Wallets Found: ${totalCount}`}</Typography>}
        fixedColumns={{ left: 1, right: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.sharedWallets.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.sharedWallets.content as SharedWallet[]) || []}
        onPaginationChange={handlePaginationChange}
      />

      <SharedWalletFormDialog
        open={[VisibleDialogType.Create, VisibleDialogType.Edit, VisibleDialogType.Enable].includes(
          visibleDialogType as VisibleDialogType,
        )}
        onClose={handleDialogClose}
        onApply={handleDialogApply}
        ids={{
          sharedWalletId: selectedSharedWalletId.current,
          walletId,
        }}
        sectionType={SectionType.Wallet}
        mode={createSharedWalletMode}
      />

      <Drawer
        open={visibleDialogType === VisibleDialogType.Details}
        drawerWidth="md"
        header={{
          title: 'Shared Wallet Details',
          onClose: handleDialogClose,
        }}
      >
        <SharedWalletDetailsDrawer
          sharedWalletId={selectedSharedWalletId.current as string}
          showParentWalletRedirection={false}
        />
      </Drawer>
    </div>
  );
};

export default SharedWalletTab;
