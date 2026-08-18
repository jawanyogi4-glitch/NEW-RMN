import { useMemo } from 'react';
import useSWR from 'swr';
import router from 'next/router';
import {
  Chip,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  MoreMenu,
  OverflowList,
  Typography,
  showSnackbar,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
  type TablePaginationState,
} from 'carter-dsl';
import { AudienceTargetKeyValues, StatusType } from 'types';
import { useQueryHelper, type FilterQueryValue, type FilterUpdate } from '@/common/query-helper.hook';
import AudienceService from '@/services/audience/audience.service';
import ROUTES from '@/common/routes';
import { getStatusChipIntent } from '@/common/status-chip.helper';
import { convertToTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { getSortBy, parseTableSort } from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { showCarterDialog } from '@/redux/actions';

const TYPE_FILTER_ID = 'type';
const STATUS_FILTER_ID = 'status';
const TYPE_QUERY_KEY = 'typeId';
const STATUS_QUERY_KEY = 'statusId';

const TYPE_OPTIONS = [
  { label: 'Text', value: 'text' },
  { label: 'Numeric', value: 'numeric' },
];

const STATUS_OPTIONS = [
  { label: 'Active', value: StatusType.Active },
  { label: 'Inactive', value: StatusType.Inactive },
];

const getKeyValueFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'key-value-filters',
    filters: [
      {
        id: TYPE_FILTER_ID,
        label: 'Type',
        selectionMode: 'single' as const,
        list: {
          options: TYPE_OPTIONS,
          search: { enabled: false },
        },
      },
      {
        id: STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: STATUS_OPTIONS,
          search: { enabled: false },
        },
      },
    ],
  },
];

const getKeyValueFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const type = getFilterQuery('type');
  const typeValue = !Array.isArray(type) ? type?.value : undefined;
  if (typeValue) {
    value[TYPE_FILTER_ID] = [typeValue];
  }

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[STATUS_FILTER_ID] = [statusValue];
  }

  return value;
};

const getKeyValueFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedType = value[TYPE_FILTER_ID]?.[0];
  const selectedStatus = value[STATUS_FILTER_ID]?.[0];

  return [
    {
      key: TYPE_QUERY_KEY,
      value: selectedType ? { label: '', value: selectedType } : [],
      queryStyle: 'short',
    },
    {
      key: STATUS_QUERY_KEY,
      value: selectedStatus ? { label: '', value: selectedStatus } : [],
      queryStyle: 'short',
    },
    {
      key: `${TYPE_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${STATUS_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

const showUpdateKeyValueStatusDialog = ({
  keyValue,
  status,
  audienceService,
  onSuccess,
}: {
  keyValue: AudienceTargetKeyValues;
  status: StatusType;
  audienceService: AudienceService;
  onSuccess: () => void;
}) => {
  const isActivating = status === StatusType.Active;
  showCarterDialog({
    title: isActivating ? 'Enable Key/values ?' : 'Disable Key/values ?',
    content: `This action will ${isActivating ? 'enable' : 'disable'} ${keyValue.name} key/values.`,
    variant: isActivating ? 'information' : 'error',
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActivating ? 'confirm-enable' : 'confirm-disable',
        children: isActivating ? 'Yes, Enable' : 'Yes, Disable',
        variant: 'primary',
        color: isActivating ? undefined : 'negative',
        onClick: () =>
          audienceService
            .updateKeyValueStatus({ id: keyValue.id, status })
            .then(() => {
              onSuccess();
              showSnackbar({
                message: 'Key/Value status successfully updated',
                type: 'success',
                testId: 'key-value-status-update-message',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

const showBulkUpdateKeyValueStatusDialog = ({
  selected,
  status,
  onSuccess,
}: {
  selected: AudienceTargetKeyValues[];
  status: StatusType;
  onSuccess: () => void;
}) => {
  const isActivating = status === StatusType.Active;
  const audienceService = new AudienceService();
  showCarterDialog({
    title: isActivating ? 'Enable Key/value(s) ?' : 'Disable Key/values(s) ?',
    content: `This action will ${isActivating ? 'enable' : 'disable'} ${selected.length} Key/values(s)`,
    variant: isActivating ? 'information' : 'error',
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActivating ? 'confirm-enable' : 'confirm-disable',
        children: isActivating ? 'Yes, Enable' : 'Yes, Disable',
        variant: 'primary',
        color: isActivating ? undefined : 'negative',
        onClick: () => {
          const variables = selected.filter(item => item.status !== status).map(pair => ({ id: pair.id, status }));
          audienceService
            .updateMultipleKeyValueStatus(variables)
            .then(() => {
              onSuccess();
              showSnackbar({
                message: 'Key/Value status successfully updated',
                type: 'success',
                testId: 'key-value-status-update-multiple-message',
              });
            })
            .catch(() => {});
        },
      },
    ],
  });
};

export const getKeyValueBulkActionItems = ({
  selected,
  onSuccess,
}: {
  selected: AudienceTargetKeyValues[];
  onSuccess: () => void;
}): MoreMenuItem[] => {
  if (!selected.length) return [];

  if (selected.every(item => item?.status === StatusType.Active)) {
    return [
      {
        id: 'disable-key-values',
        label: 'Disable Key/Value',
        variant: 'danger',
        onClick: () => showBulkUpdateKeyValueStatusDialog({ selected, status: StatusType.Inactive, onSuccess }),
      },
    ];
  }

  if (selected.every(item => item?.status && [StatusType.Draft, StatusType.Inactive].includes(item.status))) {
    return [
      {
        id: 'enable-key-values',
        label: 'Enable Key/Value',
        variant: 'brand',
        onClick: () => showBulkUpdateKeyValueStatusDialog({ selected, status: StatusType.Active, onSuccess }),
      },
    ];
  }

  return [];
};

type TGetKeyValueColumns = {
  hasAudienceEditAccess?: boolean;
  showStatusConfirmation?: (keyValue: AudienceTargetKeyValues, status: StatusType) => void;
};

const getKeyValueColumns = ({ hasAudienceEditAccess, showStatusConfirmation }: TGetKeyValueColumns) => {
  const columnHelper = createColumnHelper<AudienceTargetKeyValues>();

  const columns: ColumnDef<AudienceTargetKeyValues, any>[] = [
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,
      cell: ({ getValue, row }) =>
        hasAudienceEditAccess ? (
          <HyperLink
            variant="body-medium"
            truncate
            length={30}
            href={`${ROUTES.AUDIENCE.KEY_VALUES_FORM}/${row.original.id}`}
          >
            {getValue()}
          </HyperLink>
        ) : (
          <Typography variant="body-medium" truncate length={30}>
            {getValue()}
          </Typography>
        ),
    }),
    columnHelper.accessor('targetingKey', {
      header: 'Targeting Key',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" truncate>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      size: 120,
      cell: ({ getValue }) => <Chip label={getValue() || ''} intent={getStatusChipIntent(getValue())} />,
    }),
    columnHelper.accessor('type', {
      header: 'Type',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" truncate>
          {convertToTitleCase(getValue())}
        </Typography>
      ),
    }),
    columnHelper.accessor('values', {
      header: 'Values',
      enableSorting: false,
      cell: ({ getValue }) => <OverflowList items={getValue() || []} />,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  ];

  if (hasAudienceEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        enableSorting: false,
        size: 100,
        cell: ({ row }) => {
          const options: Array<MoreMenuItem> = [
            {
              id: 'edit-key-value',
              label: 'Edit Key/Value',
              onClick: () => {
                router.push(`${ROUTES.AUDIENCE.KEY_VALUES_FORM}/${row.original.id}`);
              },
            },
          ];
          const status = row.original.status as StatusType;
          if ([StatusType.Draft, StatusType.Inactive].includes(status)) {
            options.push({
              id: 'enable-key-value',
              label: 'Enable Key/Value',
              variant: 'success',
              onClick: () => showStatusConfirmation?.(row.original, StatusType.Active),
            });
          }
          if (status === StatusType.Active) {
            options.push({
              id: 'disable-key-value',
              label: 'Disable Key/Value',
              variant: 'danger',
              onClick: () => showStatusConfirmation?.(row.original, StatusType.Inactive),
            });
          }
          return <MoreMenu items={options} />;
        },
      }),
    );
  }

  return columns;
};

export const useKeyValuesListHelper = () => {
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateMultipleFilterQueries } = useQueryHelper();

  const { permission } = useUser();
  const hasAudienceEditAccess = permission?.AUDIENCE_KEYS_VALUES.fullAccess;
  const audienceService = useMemo(() => new AudienceService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'typeId', defaultValue: 'all' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const columns = getKeyValueColumns({
    hasAudienceEditAccess,
    showStatusConfirmation: (keyValue, status) =>
      showUpdateKeyValueStatusDialog({
        keyValue,
        status,
        audienceService,
        onSuccess: () => mutate(),
      }),
  });
  const sortString = getSortBy(columns, filters.sortType as string, filters.sortBy as string, 'createdAt');

  const { data, isLoading, isValidating, mutate } = useSWR({ key: 'key-values-list', filters, sortString }, payload => {
    const { pageNo, pageSize, search, statusId: status, typeId: type } = payload.filters;
    return audienceService.getKeyValues(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        filters: {
          search,
          status: status !== 'all' ? status : undefined,
          type: type !== 'all' ? type?.toUpperCase() : undefined,
        },
        sort: sortString,
      },
      { silent: true },
    );
  });

  const handleSearch = (search: string) => {
    updateRegularQuery({ search });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getKeyValueFilterUpdates({ value }));
  };

  const handlePaginationChange = (nextState: TablePaginationState) => {
    const { pageNo, pageSize, sort } = nextState;
    const sortBy = sort?.[0]?.id ?? '';
    const sortType = sort?.[0]?.desc ? '-' : '+';
    updateRegularQuery({ pageNo: Number(pageNo), pageSize: Number(pageSize), sortBy, sortType });
  };

  const filterGroups = getKeyValueFilterGroups();
  const filterValue = getKeyValueFilterValue({ getFilterQuery });

  return {
    filters,
    hasAudienceEditAccess,
    filterGroups,
    filterValue,
    actions: {
      handleSearch,
      handleFilterChange,
      refetch: mutate,
    },
    table: {
      loading: isLoading || isValidating,
      columns,
      list: (data?.data?.audienceTargetKeyValues?.content ?? []).filter(
        (item): item is AudienceTargetKeyValues => item != null,
      ),
      pagination: {
        pageNo: Number(filters.pageNo),
        pageSize: Number(filters.pageSize),
        totalCount: data?.data?.audienceTargetKeyValues?.totalCount ?? 0,
        sort: parseTableSort(sortString),
      },
      handlePaginationChange,
    },
  };
};
