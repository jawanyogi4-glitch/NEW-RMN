import { useEffect, useMemo, useRef, useState } from 'react';
import { Maybe, SectionType, SharedWallet, SharedWalletFilters, SharedWalletsQueryVariables, StatusType } from 'types';
import { createColumnHelper, ColumnDef, carterColors, Typography, StatusChip } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { truncateString } from '@/common/helpers';
import { DATE_FORMAT } from '@/common/constants';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import MoreMenu, { MenuItemProps } from '@/components/menu/menu.component';
import WalletService from '@/services/wallet/wallet.service';
import { showDialog } from '@/redux/actions';
import { parseTableSort, toApiSort } from '@/common/data-table.helper';
import NumericHelper from '../numeric-helper/numeric-helper.component';

type SharedWalletColumnHandlers = {
  handleWalletNameClick: (row: SharedWallet) => void;
  handleWalletEditClick: (row: SharedWallet, mode?: 'enable' | 'edit') => void;
  handleWalletStatusChange: (row: SharedWallet) => void;
};

type TSharedWalletTableHelperOptions = {
  isWalletSection?: boolean;
  additionalFilters?: SharedWalletFilters;
  isEditAllowed?: boolean;
  onActionComplete?: (action: VisibleDialogType) => void;
};

export enum VisibleDialogType {
  Details = 'details',
  Create = 'create',
  CreateFromCampaign = 'create_from_campaign',
  Edit = 'edit',
  Enable = 'enable',
}

const createSharedWalletColumns = (isEditAllowed: Maybe<boolean> | undefined, handlers: SharedWalletColumnHandlers) => {
  const columnHelper = createColumnHelper<SharedWallet>();

  const columns: ColumnDef<SharedWallet, any>[] = [
    columnHelper.accessor('name', {
      header: 'Shared Wallet Name',
      cell: info => (
        <LabelToolTip
          label={info.getValue() ?? ''}
          trimLength={20}
          buttonProps={{
            style: {
              color: carterColors['links-blue'],
            },
          }}
          onClick={() => handlers.handleWalletNameClick(info.row.original)}
        />
      ),
      enableSorting: true,
      size: 200,
    }),
    columnHelper.accessor('adItemsMapping', {
      header: 'Linked Ad Items',
      cell: info => <TableMoreItem options={info.getValue() ?? []} dataKey="name" />,
      size: 150,
      enableSorting: false,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => <StatusChip label={info.getValue() ?? ''} />,
      size: 100,
      enableSorting: false,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      cell: info => info.getValue(),
      size: 150,
      enableSorting: false,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created On',
      cell: info =>
        info.getValue() ? (
          <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          '--'
        ),
      enableSorting: true,
      size: 150,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last Updated At',
      cell: info =>
        info.getValue() ? (
          <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          '--'
        ),
      size: 150,
    }),
    columnHelper.accessor('totalBudget', {
      header: () => <RoundingTooltip>Total Budget</RoundingTooltip>,
      cell: info => <NumericHelper value={info.getValue()} fallback="$0" showTooltip />,
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Total Ad Spend</RoundingTooltip>,
      cell: info => <NumericHelper value={info.getValue()} fallback="$0" showTooltip />,
      size: 120,
      enableSorting: false,
    }),
  ];

  if (isEditAllowed) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: ({ row: { original: sharedWallet } }) => {
          const isSharedWalletEditAllowed = sharedWallet.isEditAllowed;
          const isSharedWalletStatusChangeAllowed = sharedWallet.isStatusChangeAllowed;
          const isActive = sharedWallet.status === StatusType.Active;
          const options: Array<MenuItemProps> = [];
          if (isSharedWalletEditAllowed && isActive) {
            options.push({
              label: 'Edit Shared Wallet',
              onClick: () => handlers.handleWalletEditClick(sharedWallet),
            });
          }

          if (isSharedWalletStatusChangeAllowed) {
            options.push({
              label: isActive ? 'Disable Shared Wallet' : 'Enable Shared Wallet',
              apply: label => (
                <Typography
                  variant="body-medium"
                  color={isActive ? carterColors['red-700'] : carterColors['brand-600']}
                >
                  {label}
                </Typography>
              ),
              onClick: () => handlers.handleWalletStatusChange(sharedWallet),
            });
          }
          return <MoreMenu options={options} />;
        },
        size: 100,
      }),
    );
  }

  return columns;
};

const DEFAULT_SORT = '-updatedAt';

export const useSharedWalletTabHelper = (options: TSharedWalletTableHelperOptions) => {
  const { additionalFilters, isEditAllowed, isWalletSection, onActionComplete } = options;
  const router = useRouter();
  const sharedWalletIdFromQuery = router?.query?.sharedWalletId as string;
  const sharedWalletId = useRef<string>();
  const sharedWallet = useRef<Maybe<SharedWallet>>();

  const walletService = useMemo(() => new WalletService(), []);

  const [sharedWalletFilters, setSharedWalletFilters] = useState<SharedWalletsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
    sort: DEFAULT_SORT,
  });
  const [filterKey, setFilterKey] = useState<number>(0);
  const [visibleDialogType, setVisibleDialogType] = useState<VisibleDialogType | undefined>(undefined);

  useEffect(() => {
    if (sharedWalletIdFromQuery) {
      sharedWalletId.current = sharedWalletIdFromQuery;
      setVisibleDialogType(VisibleDialogType.Details);
    }
  }, [sharedWalletIdFromQuery]);

  const {
    data,
    isLoading,
    mutate: getAllSharedWallets,
  } = useSWR({ key: 'shared-wallet-list', sharedWalletFilters, additionalFilters }, payload =>
    walletService.getSharedWallets(
      {
        ...payload.sharedWalletFilters,
        filters: {
          ...payload.sharedWalletFilters.filters,
          ...payload.additionalFilters,
        },
      },
      { silent: true },
    ),
  );

  const handlePaginationChange = (page: number, pageSize: number, sort: Array<{ id: string; desc: boolean }>) => {
    setSharedWalletFilters(prev => ({
      ...prev,
      page,
      pageSize,
      sort: toApiSort(sort, { id: 'updatedAt', desc: true }),
    }));
  };

  const handleSearchChange = (search?: string) => {
    setSharedWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleStatusFilter = (status?: string) => {
    setSharedWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        status,
      },
    }));
  };

  const handleFiltersReset = () => {
    setSharedWalletFilters({
      page: 1,
      pageSize: 10,
      filters: {},
    });
    setFilterKey(prev => prev + 1);
  };

  const handleWalletNameClick = (row: SharedWallet) => {
    sharedWalletId.current = row.id as string;
    sharedWallet.current = row;
    setVisibleDialogType(VisibleDialogType.Details);
  };

  const handleWalletEditClick = (row: SharedWallet, mode: 'enable' | 'edit' = 'edit') => {
    sharedWalletId.current = row.id as string;
    sharedWallet.current = row;
    setVisibleDialogType(mode === 'enable' ? VisibleDialogType.Enable : VisibleDialogType.Edit);
  };

  const handleWalletStatusChange = (row: SharedWallet) => {
    const isActive = row.status === StatusType.Active;
    showDialog({
      title: isActive ? 'Disable Shared Wallet ?' : 'Enable Shared Wallet',
      variant: isActive ? 'danger' : 'info',
      description: `This action will ${isActive ? 'disable' : 'enable'} ${truncateString(row.name)} shared wallet.`,
      confirmButtonProps: {
        label: isActive ? 'Yes, Disable' : 'Yes, Enable',
        onClick: () => {
          if (!isActive) {
            handleWalletEditClick(row, 'enable');
            return;
          }
          walletService
            .updateSharedWalletStatus({
              id: row.id as string,
              status: isActive ? StatusType.Inactive : StatusType.Active,
              sectionType: additionalFilters?.section as SectionType,
            })
            .then(() => {
              getAllSharedWallets();
              if (onActionComplete) {
                onActionComplete(VisibleDialogType.Enable);
              }
            });
        },
      },
      rejectButtonProps: {
        title: 'Cancel',
      },
    });
  };

  const columns = createSharedWalletColumns(isEditAllowed, {
    handleWalletNameClick,
    handleWalletEditClick,
    handleWalletStatusChange,
  });

  // dialog actions
  const handleDialogClose = () => {
    setVisibleDialogType(undefined);
    sharedWalletId.current = undefined;
    sharedWallet.current = undefined;
    if (sharedWalletIdFromQuery) {
      const newQueries = new URLSearchParams(router.query as any);
      newQueries.delete('sharedWalletId');
      router.replace({ pathname: router.pathname, query: newQueries.toString() });
    }
  };

  const handleDialogApply = () => {
    handleDialogClose();
    getAllSharedWallets();
    if (onActionComplete) {
      onActionComplete(visibleDialogType as VisibleDialogType);
    }
  };

  const showCreateSharedWalletDialog = () => {
    setVisibleDialogType(isWalletSection ? VisibleDialogType.Create : VisibleDialogType.CreateFromCampaign);
  };

  return {
    filters: {
      key: filterKey,
      filters: sharedWalletFilters.filters,
      hasAnyApplied: !!sharedWalletFilters.filters?.search?.trim() || !!sharedWalletFilters.filters?.status,
      handleSearch: handleSearchChange,
      handleStatus: handleStatusFilter,
      resetFilters: handleFiltersReset,
    },
    table: {
      columns,
      list: data?.sharedWallets.content ?? [],
      loading: isLoading,
      pagination: {
        pageSize: Number(sharedWalletFilters.pageSize),
        pageNo: Number(sharedWalletFilters.page),
        totalCount: data?.sharedWallets.totalCount ?? 0,
        sort: parseTableSort(sharedWalletFilters.sort, { id: 'updatedAt', desc: true }),
      },
      handlePagination: handlePaginationChange,
    },
    dialog: {
      visibleType: visibleDialogType,
      handleClose: handleDialogClose,
      handleApply: handleDialogApply,
      showCreateSharedWalletDialog,
    },
    sharedWallet: sharedWallet.current,
    sharedWalletId: sharedWalletId.current,
  };
};
