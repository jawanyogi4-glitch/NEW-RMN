import { Wallet, WalletType } from 'types';
import {
  Badge,
  ColumnDef,
  HyperLink,
  MoreMenu,
  NumericDisplay,
  OverflowList,
  Typography,
  createColumnHelper,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { toTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import ROUTES from '@/common/routes';
import { WALLET_TYPE_OPTIONS } from '@/common/picker-options';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { SelectOption } from '@/types/common';
import { Banknote, PauseCircleIcon, PencilIcon } from '@/lib/icons';
import RoundingHeader from '../components/rounding-header/rounding-header.component';

export const WALLET_TYPE_FILTER_ID = 'walletType';
export const ADVERTISER_FILTER_ID = 'advertiser';
export const WALLET_TYPE_QUERY_KEY = 'walletTypeId';
export const ADVERTISER_QUERY_KEY = 'advertiserId';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | [];
  queryStyle?: 'long' | 'short';
};

type TGetOnsiteWalletColumns = {
  isPublisher?: boolean;
  hasEditPermission?: boolean;
  onSuspendClick?: (row: Wallet) => void;
  onManageFundClick?: (row: Wallet) => void;
  onEditWalletClick?: (row: Wallet) => void;
};

type GetOnsiteWalletFilterGroupsArgs = {
  isPublisher?: boolean;
  advertiserList: AdvertiserDropDownItem[];
  advertiserTotalCount: number;
  isLoadingAdvertiser: boolean;
  onAdvertiserSearch: (search: string) => void;
  onAdvertiserOpen: () => void;
  onAdvertiserLoadMore: () => void;
};

type GetOnsiteWalletFilterUpdatesArgs = {
  value: TableFilterValue;
  isPublisher?: boolean;
};

export const getOnsiteWalletFilterGroups = ({
  isPublisher,
  advertiserList,
  advertiserTotalCount,
  isLoadingAdvertiser,
  onAdvertiserSearch,
  onAdvertiserOpen,
  onAdvertiserLoadMore,
}: GetOnsiteWalletFilterGroupsArgs): TableFilterGroup[] => {
  if (!isPublisher) {
    return [{ id: 'onsite-wallet-filters', filters: [] }];
  }

  return [
    {
      id: 'onsite-wallet-filters',
      filters: [
        {
          id: WALLET_TYPE_FILTER_ID,
          label: 'Wallet Types',
          selectionMode: 'single' as const,
          list: {
            options: WALLET_TYPE_OPTIONS.map(option => ({
              label: option.label,
              value: option.value,
            })),
            search: { enabled: false },
          },
        },
        {
          id: ADVERTISER_FILTER_ID,
          label: 'Advertiser',
          selectionMode: 'single' as const,
          list: {
            options: advertiserList.map(option => ({
              label: option.label,
              value: String(option.value),
            })),
            totalCount: advertiserTotalCount,
            loading: isLoadingAdvertiser,
            search: {
              enabled: true,
              placeholder: 'Search advertisers',
              onSearch: onAdvertiserSearch,
            },
            onOpen: onAdvertiserOpen,
            onLoadMore: onAdvertiserLoadMore,
          },
        },
      ],
    },
  ];
};

export const getOnsiteWalletFilterValue = ({
  getFilterQuery,
  isPublisher,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
  isPublisher?: boolean;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  if (!isPublisher) {
    return value;
  }

  const walletType = getFilterQuery('walletType');
  const walletTypeValue = !Array.isArray(walletType) ? walletType?.value : undefined;
  if (walletTypeValue) {
    value[WALLET_TYPE_FILTER_ID] = [walletTypeValue];
  }

  const advertiser = getFilterQuery('advertiser');
  const advertiserValue = !Array.isArray(advertiser) ? advertiser?.value : undefined;
  if (advertiserValue) {
    value[ADVERTISER_FILTER_ID] = [String(advertiserValue)];
  }

  return value;
};

export const getOnsiteWalletFilterUpdates = ({
  value,
  isPublisher,
}: GetOnsiteWalletFilterUpdatesArgs): FilterUpdate[] => {
  if (!isPublisher) {
    return [];
  }

  const selectedType = value[WALLET_TYPE_FILTER_ID]?.[0];
  const selectedAdvertiser = value[ADVERTISER_FILTER_ID]?.[0];

  return [
    {
      key: WALLET_TYPE_QUERY_KEY,
      value: selectedType ? { label: '', value: selectedType } : [],
      queryStyle: 'short',
    },
    {
      key: ADVERTISER_QUERY_KEY,
      value: selectedAdvertiser ? { label: '', value: selectedAdvertiser } : [],
      queryStyle: 'short',
    },
    // Clear legacy name params from the previous filter query format.
    {
      key: `${WALLET_TYPE_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${ADVERTISER_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

export const getOnsiteWalletColumns = (config: TGetOnsiteWalletColumns = {}) => {
  const { isPublisher, hasEditPermission, onEditWalletClick, onManageFundClick, onSuspendClick } = config;
  const columnHelper = createColumnHelper<Wallet>();
  const columns: ColumnDef<Wallet, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: row => (
        <HyperLink href={`${ROUTES.WALLET.BASE}/${row.row.original.id}`} variant="body-medium" length={30}>
          {row.row.original.name}
        </HyperLink>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Wallet ID',
      cell: info => <Badge size="medium">{info.getValue()}</Badge>,
      enableSorting: true,
    }),
  );

  if (isPublisher) {
    columns.push(
      columnHelper.accessor('type', {
        header: 'Wallet type',
        cell: info => <Typography variant="body-medium">{toTitleCase(info.row.original?.type)}</Typography>,
        enableSorting: true,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('parentCompany', {
      header: 'Parent Company',
      enableSorting: false,
      cell: ({ getValue }) => <Typography variant="body-medium">{getValue()?.name || '--'}</Typography>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertisers',
      enableSorting: false,
      cell: info => {
        const walletType = info.row.original.type;
        if (walletType === WalletType.AdvertiserSpecific) {
          return (
            <Typography variant="body-medium" length={30}>
              {info.row.original.advertiserName ?? ''}
            </Typography>
          );
        }
        if (walletType === WalletType.ParentLevel) {
          return (
            <OverflowList
              items={info.row?.original.parentLevelAdvertisersMapping || []}
              getLabel={item => item.name ?? ''}
              variant="body-medium"
              length={30}
              noWrap
            />
          );
        }
        return <Typography variant="body-medium">All</Typography>;
      },
    }),
    columnHelper.accessor('userGroupIdList', {
      header: 'Teams',
      enableSorting: false,
      cell: info => {
        return info.row?.original.allowAllUserGroups ? (
          <Typography variant="body-medium">All</Typography>
        ) : (
          <OverflowList
            items={info.row.original?.userGroupMapping ?? []}
            getLabel={item => item.name ?? ''}
            variant="body-medium"
            length={30}
            noWrap
          />
        );
      },
    }),
    columnHelper.accessor('totalAmount', {
      header: () => <RoundingHeader>Total Added</RoundingHeader>,
      meta: { label: 'Total Added' },
      cell: info => (
        <NumericDisplay
          value={info.row.original.totalAmount}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingHeader>Total Ad Spend</RoundingHeader>,
      meta: { label: 'Total Ad Spend' },
      cell: info => (
        <NumericDisplay value={info.row.original.adSpent} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('currentBalance', {
      header: () => <RoundingHeader>Available Balance</RoundingHeader>,
      meta: { label: 'Available Balance' },
      cell: info => (
        <NumericDisplay
          value={info.row.original.currentBalance}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ row }) =>
        row.original.startDate ? (
          <DateTime date={row.original.startDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ row }) =>
        row.original.endDate ? (
          <DateTime date={row.original.endDate} roundOff dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
  );

  if (hasEditPermission) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.isEditAllowed ? (
            <MoreMenu
              items={[
                {
                  id: 'edit-wallet',
                  label: 'Edit Wallet',
                  icon: <PencilIcon />,
                  onClick: () => onEditWalletClick?.(row.original),
                },
                {
                  id: 'manage-fund',
                  label: 'Manage Fund',
                  icon: <Banknote />,
                  onClick: () => onManageFundClick?.(row.original),
                },
                {
                  id: 'suspend-wallet',
                  label: 'Suspend Wallet',
                  icon: <PauseCircleIcon />,
                  variant: 'danger',
                  onClick: () => onSuspendClick?.(row.original),
                },
              ]}
            />
          ) : (
            <Typography variant="body-medium">--</Typography>
          ),
      }),
    );
  }

  return columns;
};
