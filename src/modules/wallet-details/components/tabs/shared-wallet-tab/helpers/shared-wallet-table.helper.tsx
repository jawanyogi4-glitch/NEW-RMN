import { SharedWallet, StatusType } from 'types';
import {
  Chip,
  type ChipIntent,
  ColumnDef,
  Button,
  MoreMenu,
  type MoreMenuItem,
  NumericDisplay,
  OverflowList,
  Typography,
  carterColors,
  createColumnHelper,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { DATE_FORMAT } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import { PARTIAL_STATUS_OPTIONS } from '@/common/picker-options';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { CircleCheck, PauseCircleIcon, PencilIcon } from '@/lib/icons';
import RoundingHeader from '@/modules/wallets/wallet/components/rounding-header/rounding-header.component';
import { SelectOption } from '@/types/common';

export const STATUS_FILTER_ID = 'status';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type SharedWalletColumnHandlers = {
  handleWalletNameClick: (row: SharedWallet) => void;
  handleWalletEditClick: (row: SharedWallet, mode?: 'enable' | 'edit') => void;
  handleWalletStatusChange: (row: SharedWallet) => void;
};

type GetSharedWalletTableColumnsArgs = {
  isEditAllowed?: boolean;
  handlers: SharedWalletColumnHandlers;
};

export enum VisibleDialogType {
  Details = 'details',
  Create = 'create',
  Edit = 'edit',
  Enable = 'enable',
}

const getStatusChipIntent = (status?: string | null): ChipIntent => {
  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    default:
      return 'neutral';
  }
};

export const getSharedWalletFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'shared-wallet-filters',
    filters: [
      {
        id: STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: PARTIAL_STATUS_OPTIONS.map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: false },
        },
      },
    ],
  },
];

export const getSharedWalletFilterValue = (getFilterQuery: (key: string) => FilterQueryValue): TableFilterValue => {
  const value: TableFilterValue = {};
  const status = getFilterQuery(STATUS_FILTER_ID);
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[STATUS_FILTER_ID] = [statusValue];
  }
  return value;
};

export const getSharedWalletTableColumns = ({ isEditAllowed, handlers }: GetSharedWalletTableColumnsArgs) => {
  const columnHelper = createColumnHelper<SharedWallet>();

  const columns: ColumnDef<SharedWallet, any>[] = [
    columnHelper.accessor('name', {
      header: 'Shared Wallet Name',
      cell: info => (
        <Button variant="tertiary" size="small" onClick={() => handlers.handleWalletNameClick(info.row.original)}>
          <Typography length={20} variant="body-medium" color={carterColors['text-link']}>
            {info.getValue() ?? ''}
          </Typography>
        </Button>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('adItemsMapping', {
      header: 'Linked Ad Items',
      cell: info => {
        const items = (info.row.original.adItemsMapping ?? []).filter((item): item is NonNullable<typeof item> =>
          Boolean(item),
        );
        return <OverflowList items={items} getLabel={item => item.name ?? ''} variant="body-medium" noWrap />;
      },
      enableSorting: false,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => <Chip label={toTitleCase(info.getValue() ?? '')} intent={getStatusChipIntent(info.getValue())} />,
      enableSorting: false,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info.getValue() ?? '--'}
        </Typography>
      ),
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
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last Updated At',
      cell: info =>
        info.getValue() ? (
          <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('totalBudget', {
      header: () => <RoundingHeader>Total Budget</RoundingHeader>,
      meta: { label: 'Total Budget' },
      cell: info => (
        <NumericDisplay value={info.getValue()} fallback="$0" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingHeader>Total Ad Spend</RoundingHeader>,
      meta: { label: 'Total Ad Spend' },
      cell: info => (
        <NumericDisplay value={info.getValue()} fallback="$0" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: false,
    }),
  ];

  if (isEditAllowed) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        enableSorting: false,
        cell: ({ row: { original: sharedWallet } }) => {
          const isSharedWalletEditAllowed = sharedWallet.isEditAllowed;
          const isSharedWalletStatusChangeAllowed = sharedWallet.isStatusChangeAllowed;
          const isActive = sharedWallet.status === StatusType.Active;
          const items: MoreMenuItem[] = [];

          if (isSharedWalletEditAllowed && isActive) {
            items.push({
              id: 'edit-shared-wallet',
              label: 'Edit Shared Wallet',
              icon: <PencilIcon />,
              onClick: () => handlers.handleWalletEditClick(sharedWallet),
            });
          }

          if (isSharedWalletStatusChangeAllowed) {
            items.push({
              id: isActive ? 'disable-shared-wallet' : 'enable-shared-wallet',
              label: isActive ? 'Disable Shared Wallet' : 'Enable Shared Wallet',
              icon: isActive ? <PauseCircleIcon /> : <CircleCheck />,
              variant: isActive ? 'danger' : 'brand',
              onClick: () => handlers.handleWalletStatusChange(sharedWallet),
            });
          }

          return items.length > 0 ? <MoreMenu items={items} /> : <Typography variant="body-medium">--</Typography>;
        },
      }),
    );
  }

  return columns;
};
