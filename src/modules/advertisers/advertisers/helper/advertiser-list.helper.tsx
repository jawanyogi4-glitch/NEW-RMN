import { Advertiser, PlatformScope, StatusType, UserAdvanced } from 'types';
import {
  Badge,
  Button,
  Chip,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  MoreMenu,
  NumericDisplay,
  OverflowList,
  Typography,
  carterColors,
  type ChipIntent,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import router from 'next/router';
import { convertToTitleCase, toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { DATE_FORMAT } from '@/common/constants';
import { ADVERTISER_TYPES, PARTIAL_STATUS_OPTIONS } from '@/common/picker-options';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { SelectOption } from '@/types/common';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { showAlert, showCarterDialog } from '@/redux/actions';

export const STATUS_FILTER_ID = 'status';
export const TYPE_FILTER_ID = 'type';
export const PARENT_COMPANY_FILTER_ID = 'parentCompany';
export const STATUS_QUERY_KEY = 'statusId';
export const TYPE_QUERY_KEY = 'typeId';
export const PARENT_COMPANY_QUERY_KEY = 'parentCompanyId';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | [];
  queryStyle?: 'long' | 'short';
};

type TGetAdvertiserListColumns = {
  hasAdvertiserEditAccess?: boolean;
  handleAdvertiserDrawerOpen?: (row: Advertiser) => void;
  handleUpdateStatus?: (row: Advertiser) => void;
  hasOffsiteAccess?: boolean;
};

type GetAdvertiserFilterGroupsArgs = {
  parentCompanyList: SelectOption<string>[];
  parentCompanyTotalCount: number;
  isLoadingParentCompany: boolean;
  onParentCompanySearch: (search: string) => void;
  onParentCompanyLoadMore: () => void;
};

export const getStatusChipIntent = (status?: string | null): ChipIntent => {
  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    default:
      return 'neutral';
  }
};

export const getAdvertiserFilterGroups = ({
  parentCompanyList,
  parentCompanyTotalCount,
  isLoadingParentCompany,
  onParentCompanySearch,
  onParentCompanyLoadMore,
}: GetAdvertiserFilterGroupsArgs): TableFilterGroup[] => [
  {
    id: 'advertiser-filters',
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
      {
        id: TYPE_FILTER_ID,
        label: 'Category',
        selectionMode: 'single' as const,
        list: {
          options: ADVERTISER_TYPES.map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: true, placeholder: 'Search categories' },
        },
      },
      {
        id: PARENT_COMPANY_FILTER_ID,
        label: 'Parent Company',
        selectionMode: 'single' as const,
        list: {
          options: parentCompanyList.map(option => ({
            label: option.label,
            value: String(option.value),
          })),
          totalCount: parentCompanyTotalCount,
          loading: isLoadingParentCompany,
          search: {
            enabled: true,
            placeholder: 'Search parent company',
            onSearch: onParentCompanySearch,
          },
          onLoadMore: onParentCompanyLoadMore,
        },
      },
    ],
  },
];

export const getAdvertiserFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[STATUS_FILTER_ID] = [statusValue];
  }

  const type = getFilterQuery('type');
  const typeValue = !Array.isArray(type) ? type?.value : undefined;
  if (typeValue) {
    value[TYPE_FILTER_ID] = [typeValue];
  }

  const parentCompany = getFilterQuery('parentCompany');
  const parentCompanyValue = !Array.isArray(parentCompany) ? parentCompany?.value : undefined;
  if (parentCompanyValue) {
    value[PARENT_COMPANY_FILTER_ID] = [String(parentCompanyValue)];
  }

  return value;
};

export const getAdvertiserFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedStatus = value[STATUS_FILTER_ID]?.[0];
  const selectedType = value[TYPE_FILTER_ID]?.[0];
  const selectedParent = value[PARENT_COMPANY_FILTER_ID]?.[0];

  return [
    {
      key: STATUS_QUERY_KEY,
      value: selectedStatus ? { label: '', value: selectedStatus } : [],
      queryStyle: 'short',
    },
    {
      key: TYPE_QUERY_KEY,
      value: selectedType ? { label: '', value: selectedType } : [],
      queryStyle: 'short',
    },
    {
      key: PARENT_COMPANY_QUERY_KEY,
      value: selectedParent ? { label: '', value: selectedParent } : [],
      queryStyle: 'short',
    },
    // Clear legacy name params from the previous filter query format.
    {
      key: `${STATUS_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${TYPE_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${PARENT_COMPANY_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

export const getAdvertiserListColumns = (config: TGetAdvertiserListColumns = {}) => {
  const { hasAdvertiserEditAccess, hasOffsiteAccess, handleAdvertiserDrawerOpen, handleUpdateStatus } = config;
  const columnHelper = createColumnHelper<Advertiser & { composition?: string; actions?: boolean }>();
  const columns: ColumnDef<Advertiser, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info =>
        hasAdvertiserEditAccess ? (
          <HyperLink href={`${ROUTES.ADVERTISERS.BASE}/${info.row.original.id}`} variant="body-medium" length={30}>
            {info.row.original.name ?? ''}
          </HyperLink>
        ) : (
          <Typography variant="body-medium" length={30}>
            {info.row.original.name ?? ''}
          </Typography>
        ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Advertiser ID',
      cell: info => <Badge size="medium">{info.getValue() ?? '--'}</Badge>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('parentCompanyName', {
      header: 'Parent Company',
      cell: info => (
        <Typography variant="body-medium" length={20}>
          {info.getValue() ?? '--'}
        </Typography>
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('parentCompanyId', {
      header: 'Parent Company ID',
      cell: info => <Badge size="medium">{info.getValue() ?? '--'}</Badge>,
      size: 120,
      enableSorting: false,
    }),
  );

  if (hasOffsiteAccess) {
    columns.push(
      columnHelper.accessor('domains', {
        header: 'Domains',
        cell: info => (
          <OverflowList
            items={(info.getValue() ?? []) as string[]}
            getLabel={item => item}
            variant="body-medium"
            noWrap
          />
        ),
        size: 120,
        enableSorting: false,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => (
        <Chip
          label={toTitleCase(info.row.original.status || '')}
          intent={getStatusChipIntent(info.row.original.status)}
          size="small"
        />
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('publisherSharePerc', {
      header: 'Revenue Sharing',
      cell: info => (
        <NumericDisplay
          value={info.row.original.publisherSharePerc}
          mode="percentage"
          fallback="--"
          variant="body-medium"
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('type', {
      header: 'Category',
      cell: info => (
        <OverflowList
          items={(info.getValue() ?? '')
            .split(', ')
            .filter(Boolean)
            .map((item: string) => convertToTitleCase(item))}
          getLabel={item => item}
          variant="body-medium"
          noWrap
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('composition', {
      header: 'Composition',
      cell: info => (
        <Button variant="tertiary" size="small" onClick={() => handleAdvertiserDrawerOpen?.(info.row.original)}>
          See All Users
        </Button>
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      cell: info => <DateTime date={info.row.original.createdAt} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
  );

  if (hasAdvertiserEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: ({ row }) => (
          <MoreMenu
            items={[
              {
                id: 'edit-advertiser',
                label: 'Edit Advertiser',
                onClick: () => {
                  router.push(`${ROUTES.ADVERTISERS.BASE}/${row.original.id}`);
                },
              },
              {
                id: 'toggle-status',
                label: row.original.status === StatusType.Active ? 'Disable Advertiser' : 'Enable Advertiser',
                variant: row.original.status === StatusType.Active ? 'danger' : 'brand',
                onClick: () => handleUpdateStatus?.(row.original),
              },
            ]}
          />
        ),
      }),
    );
  }
  return columns;
};

export const userCompositionColumns = ({ platformScope }: { platformScope: PlatformScope & { both?: boolean } }) => {
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: Array<ColumnDef<UserAdvanced, any>> = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 120,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue() || ''}
        </Typography>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      size: 120,
      enableSorting: true,
    }),
  );
  if (platformScope.onsite) {
    columns.push(
      columnHelper.accessor('userType', {
        header: 'Role',
        size: 120,
        cell: ({ getValue }) => toTitleCase(getValue() || ''),
        enableSorting: false,
      }),
    );
  }
  columns.push(
    columnHelper.accessor('lastLoginTimestamp', {
      header: 'Last active',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY} />,
      size: 140,
      enableSorting: false,
    }),
  );

  return columns;
};

type AdvertiserStatusContentProps = {
  message: string;
};

export const AdvertiserStatusContent = ({ message }: AdvertiserStatusContentProps) => (
  <Typography variant="body-default" color={carterColors['text-secondary']}>
    {message}
  </Typography>
);

type ShowUpdateAdvertiserStatusDialogArgs = {
  advertiser: Advertiser;
  advertiserService: AdvertiserService;
  onSuccess: () => void;
};

export const showUpdateAdvertiserStatusDialog = ({
  advertiser,
  advertiserService,
  onSuccess,
}: ShowUpdateAdvertiserStatusDialogArgs) => {
  const isActive = advertiser.status === StatusType.Active;
  showCarterDialog({
    title: isActive ? 'Disable Advertiser ?' : 'Enable Advertiser ?',
    variant: isActive ? 'error' : 'information',
    Content: AdvertiserStatusContent,
    contentProps: {
      message: isActive
        ? `This action will disable ${advertiser.name} from this network and cannot be linked for all purposes.`
        : `This action will enable ${advertiser.name} in this network.`,
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-disable' : 'confirm-enable',
        children: isActive ? 'Yes, Disable' : 'Yes, Enable',
        variant: 'primary',
        color: isActive ? 'negative' : undefined,
        onClick: () =>
          advertiserService
            .updateAdvertiserStatus(advertiser.id as string, isActive ? StatusType.Inactive : StatusType.Active)
            .then(() => {
              onSuccess();
              showAlert({
                title: 'Advertiser status successfully updated',
                variant: 'success',
                testId: 'advertiser-status-update-message',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

type ShowBulkUpdateAdvertiserStatusDialogArgs = {
  selected: Advertiser[];
  status: StatusType;
  advertiserService: AdvertiserService;
  onSuccess: () => void;
};

export const showBulkUpdateAdvertiserStatusDialog = ({
  selected,
  status,
  advertiserService,
  onSuccess,
}: ShowBulkUpdateAdvertiserStatusDialogArgs) => {
  const isActive = status === StatusType.Active;
  showCarterDialog({
    title: isActive ? 'Disable Advertiser(s) ?' : 'Enable Advertiser(s) ?',
    variant: isActive ? 'error' : 'information',
    Content: AdvertiserStatusContent,
    contentProps: {
      message: isActive
        ? `This action will disable ${selected.length} Advertisers from this network and cannot be linked for all purposes.`
        : `This action will enable ${selected.length} Advertisers in this network.`,
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-disable' : 'confirm-enable',
        children: isActive ? 'Yes, Disable' : 'Yes, Enable',
        variant: 'primary',
        color: isActive ? 'negative' : undefined,
        onClick: () =>
          advertiserService
            .multiStatusChangeAdvertiserById(selected, isActive ? StatusType.Inactive : StatusType.Active)
            .then(res => {
              onSuccess();
              showAlert({ title: res.msg, variant: 'success' });
            })
            .catch(() => {}),
      },
    ],
  });
};

type HandleAdvertiserBulkActionArgs = {
  status: StatusType;
  selected: Advertiser[];
  advertiserService: AdvertiserService;
  onSuccess: () => void;
};

export const handleAdvertiserBulkAction = ({
  status,
  selected,
  advertiserService,
  onSuccess,
}: HandleAdvertiserBulkActionArgs) => {
  if (!selected.length) {
    showAlert({ title: 'Select at least one advertiser', variant: 'warning' });
    return;
  }

  const isDisableAction = status === StatusType.Active;
  const isValidSelection = isDisableAction
    ? selected.every(item => item.status === StatusType.Active)
    : selected.every(item => item.status === StatusType.Inactive);

  if (!isValidSelection) {
    showAlert({ title: 'No actions available for the current selection', variant: 'warning' });
    return;
  }

  showBulkUpdateAdvertiserStatusDialog({ selected, status, advertiserService, onSuccess });
};

type GetAdvertiserBulkActionItemsArgs = {
  selected: Advertiser[];
  advertiserService: AdvertiserService;
  onSuccess: () => void;
};

export const getAdvertiserBulkActionItems = ({
  selected,
  advertiserService,
  onSuccess,
}: GetAdvertiserBulkActionItemsArgs): MoreMenuItem[] => {
  if (!selected.length) return [];

  if (selected.every(item => item.status === StatusType.Active)) {
    return [
      {
        id: 'disable-advertisers',
        label: 'Disable Advertiser',
        variant: 'danger',
        onClick: () =>
          handleAdvertiserBulkAction({
            status: StatusType.Active,
            selected,
            advertiserService,
            onSuccess,
          }),
      },
    ];
  }

  if (selected.every(item => item.status === StatusType.Inactive)) {
    return [
      {
        id: 'enable-advertisers',
        label: 'Enable Advertiser',
        variant: 'brand',
        onClick: () =>
          handleAdvertiserBulkAction({
            status: StatusType.Inactive,
            selected,
            advertiserService,
            onSuccess,
          }),
      },
    ];
  }

  return [];
};
