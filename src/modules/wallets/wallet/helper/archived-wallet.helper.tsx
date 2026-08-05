import { Wallet, WalletKind, WalletType } from 'types';
import {
  Badge,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  NumericDisplay,
  OverflowList,
  Typography,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { DATE_FORMAT } from '@/common/constants';
import useDateParser from '@/common/hooks/data-parser.hook';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { WALLET_KIND_OPTIONS, WALLET_TYPE_OPTIONS } from '@/common/picker-options';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { SelectOption } from '@/types/common';

export const WALLET_KIND_FILTER_ID = 'walletKind';
export const WALLET_TYPE_FILTER_ID = 'walletType';
export const ADVERTISER_FILTER_ID = 'advertiser';
export const WALLET_KIND_QUERY_KEY = 'walletKindId';
export const WALLET_TYPE_QUERY_KEY = 'walletTypeId';
export const ADVERTISER_QUERY_KEY = 'advertiserId';

type PlatformScope = {
  onsite: boolean;
  offsite: boolean;
  both?: boolean;
};

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | [];
  queryStyle?: 'long' | 'short';
};

type IArchiveWallet = {
  isPublisher?: boolean;
};

type GetArchivedWalletFilterGroupsArgs = {
  isPublisher?: boolean;
  canViewOffsiteWallets: boolean;
  platformScope: PlatformScope;
  advertiserList: AdvertiserDropDownItem[];
  advertiserTotalCount: number;
  isLoadingAdvertiser: boolean;
  onAdvertiserSearch: (search: string) => void;
  onAdvertiserOpen: () => void;
  onAdvertiserLoadMore: () => void;
};

type GetArchivedWalletFilterUpdatesArgs = {
  value: TableFilterValue;
  isPublisher?: boolean;
  canViewOffsiteWallets: boolean;
  platformScope: PlatformScope;
};

export const getWalletKinds = ({
  walletKindId,
  platformScope,
  canViewOffsiteWallets,
}: {
  walletKindId?: string;
  platformScope: PlatformScope;
  canViewOffsiteWallets: boolean;
}): WalletKind[] => {
  if (platformScope.both) {
    if (!canViewOffsiteWallets) {
      return [WalletKind.Onsite];
    }
    return walletKindId ? [walletKindId as WalletKind] : [WalletKind.Onsite, WalletKind.Offsite];
  }
  if (platformScope.onsite) {
    return [WalletKind.Onsite];
  }
  return canViewOffsiteWallets ? [WalletKind.Offsite] : [WalletKind.Onsite];
};

export const getArchivedWalletFilterGroups = ({
  isPublisher,
  canViewOffsiteWallets,
  platformScope,
  advertiserList,
  advertiserTotalCount,
  isLoadingAdvertiser,
  onAdvertiserSearch,
  onAdvertiserOpen,
  onAdvertiserLoadMore,
}: GetArchivedWalletFilterGroupsArgs): TableFilterGroup[] => {
  const filters = [];

  if (platformScope.both && canViewOffsiteWallets) {
    filters.push({
      id: WALLET_KIND_FILTER_ID,
      label: 'Wallet Destination',
      selectionMode: 'single' as const,
      list: {
        options: WALLET_KIND_OPTIONS.map(option => ({
          label: option.label,
          value: option.value,
        })),
        search: { enabled: false },
      },
    });
  }

  if (isPublisher) {
    filters.push(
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
    );
  }

  return [
    {
      id: 'archived-wallet-filters',
      filters,
    },
  ];
};

export const getArchivedWalletFilterValue = ({
  getFilterQuery,
  isPublisher,
  canViewOffsiteWallets,
  platformScope,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
  isPublisher?: boolean;
  canViewOffsiteWallets: boolean;
  platformScope: PlatformScope;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  if (platformScope.both && canViewOffsiteWallets) {
    const walletKind = getFilterQuery('walletKind');
    const walletKindValue = !Array.isArray(walletKind) ? walletKind?.value : undefined;
    if (walletKindValue) {
      value[WALLET_KIND_FILTER_ID] = [walletKindValue];
    }
  }

  if (isPublisher) {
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
  }

  return value;
};

export const getArchivedWalletFilterUpdates = ({
  value,
  isPublisher,
  canViewOffsiteWallets,
  platformScope,
}: GetArchivedWalletFilterUpdatesArgs): FilterUpdate[] => {
  const updates: FilterUpdate[] = [];

  if (platformScope.both && canViewOffsiteWallets) {
    const selectedKind = value[WALLET_KIND_FILTER_ID]?.[0];
    updates.push(
      {
        key: WALLET_KIND_QUERY_KEY,
        value: selectedKind ? { label: '', value: selectedKind } : [],
        queryStyle: 'short',
      },
      {
        key: `${WALLET_KIND_FILTER_ID}Name`,
        value: [],
        queryStyle: 'short',
      },
    );
  }

  if (isPublisher) {
    const selectedType = value[WALLET_TYPE_FILTER_ID]?.[0];
    const selectedAdvertiser = value[ADVERTISER_FILTER_ID]?.[0];
    updates.push(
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
    );
  }

  return updates;
};

export const getArchivedWalletColumns = (config: IArchiveWallet = {}) => {
  const { isPublisher } = config;
  const columnHelper = createColumnHelper<Wallet>();
  const { getParsedDate } = useDateParser();
  const columns: ColumnDef<Wallet, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: row => (
        <HyperLink href={`${ROUTES.WALLET.BASE}/${row.row.original.id}`} variant="body-medium" length={30}>
          {row.row.original.name}
        </HyperLink>
      ),
      size: 250,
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
    columnHelper.accessor('advertiserName', {
      header: 'Advertisers',
      enableSorting: false,
      size: 200,
      cell: info => {
        const walletType = info.row.original.type;
        if (walletType !== WalletType.Open) {
          return <Typography variant="body-medium">{info.row.original.advertiserName ?? ''}</Typography>;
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
            noWrap
          />
        );
      },
    }),
    columnHelper.accessor('totalAmount', {
      header: 'Total Added',
      cell: info => (
        <NumericDisplay value={info.row.original.totalAmount} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
      size: 140,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ row }) =>
        row.original.startDate ? (
          <DateTime date={row.original.startDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ row }) =>
        row.original.endDate ? (
          <DateTime date={row.original.endDate} roundOff dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('archivedAt', {
      header: 'Archived on',
      cell: info => (
        <Typography variant="body-medium">
          {getParsedDate(info.row.original.archivedAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM_DOT)}
        </Typography>
      ),
      size: 140,
      enableSorting: true,
    }),
  );

  return columns;
};
