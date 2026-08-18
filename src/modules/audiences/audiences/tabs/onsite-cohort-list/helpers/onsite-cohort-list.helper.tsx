import useSWR from 'swr';
import router from 'next/router';
import {
  Chip,
  ColumnDef,
  createColumnHelper,
  MoreMenu,
  NumericDisplay,
  OverflowList,
  Typography,
  showSnackbar,
  type ChipIntent,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
  type TablePaginationState,
} from 'carter-dsl';
import { StatusType } from 'types';
import { useQueryHelper, type FilterQueryValue, type FilterUpdate } from '@/common/query-helper.hook';
import ROUTES from '@/common/routes';
import { getStatusChipIntent } from '@/common/status-chip.helper';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { parseTableSort } from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { AudienceType, ExecutionStatus, Segment } from '@/models';
import { showCarterDialog } from '@/redux/actions';
import { getSegments, setSegmentStatus } from '@/services/audience/audience-data-weaver.service';
import logger from '@/common/logger';
import { convertToTitleCase } from '@/common/helpers';

const TYPE_FILTER_ID = 'type';
const STATUS_FILTER_ID = 'status';
const TYPE_QUERY_KEY = 'typeId';
const STATUS_QUERY_KEY = 'statusId';

const TYPE_OPTIONS = [
  { label: 'Static', value: AudienceType.CSV },
  { label: 'Dynamic', value: AudienceType.DYNAMIC },
  { label: 'Combination', value: AudienceType.COMBINATION },
];

const STATUS_OPTIONS = [
  { label: 'Active', value: StatusType.Active },
  { label: 'Inactive', value: StatusType.Inactive },
];

const SORT_KEYS: Record<string, string> = {
  name: 'segment_name',
  createdAt: 'created_at',
};

const getExecutionStatusIntent = (status?: ExecutionStatus | null): ChipIntent => {
  if (status === ExecutionStatus.SUCCESS) return 'positive';
  if (status === ExecutionStatus.FAILED) return 'negative';
  return 'warning';
};

const getExecutionStatusLabel = (status?: ExecutionStatus | null) => {
  if (status === ExecutionStatus.SUCCESS) return ExecutionStatus.SUCCESS;
  if (status === ExecutionStatus.FAILED) return ExecutionStatus.FAILED;
  return ExecutionStatus.IN_PROGRESS;
};

export const isOnsiteCohortEditDisabled = (segment?: Segment | null) =>
  segment?.executionStatus === ExecutionStatus.IN_PROGRESS;

const getTypeLabel = (type?: AudienceType | null) => {
  if (type === AudienceType.CSV) return 'Static';
  if (type === AudienceType.DYNAMIC) return 'Dynamic';
  return 'Combination';
};

const getSegmentApiSort = (sortBy?: string, sortType?: string) => {
  const sortKey = SORT_KEYS[sortBy ?? 'createdAt'] ?? SORT_KEYS.createdAt;
  const direction = sortType === '+' ? 'asc' : 'desc';
  return `${sortKey}:${direction}`;
};

const getOnsiteCohortFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'onsite-cohort-filters',
    filters: [
      {
        id: STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: STATUS_OPTIONS,
          search: { enabled: false },
        },
      },
      {
        id: TYPE_FILTER_ID,
        label: 'Type',
        selectionMode: 'single' as const,
        list: {
          options: TYPE_OPTIONS,
          search: { enabled: false },
        },
      },
    ],
  },
];

const getOnsiteCohortFilterValue = ({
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

const getOnsiteCohortFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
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

const showUpdateSegmentStatusDialog = ({
  segment,
  isActive,
  userId,
  onSuccess,
}: {
  segment: Segment;
  isActive: boolean;
  userId: string;
  onSuccess: () => void;
}) => {
  showCarterDialog({
    title: isActive ? 'Enable Audience?' : 'Disable Audience?',
    content: isActive
      ? 'This action will enable the audience in this network'
      : 'This action will disable the audience from this network and cannot be used in future targeting.',
    variant: isActive ? 'information' : 'error',
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-enable' : 'confirm-disable',
        children: isActive ? 'Yes, Enable' : 'Yes, Disable',
        variant: 'primary',
        color: isActive ? undefined : 'negative',
        onClick: () =>
          setSegmentStatus([segment.id], isActive, userId)
            .then(() => {
              onSuccess();
              showSnackbar({
                message: isActive ? 'Cohort enabled successfully' : 'Cohort disabled successfully',
                type: 'success',
                testId: 'onsite-cohort-status-update-message',
              });
            })
            .catch(err => {
              logger.error(err);
            }),
      },
    ],
  });
};

const showBulkUpdateSegmentStatusDialog = ({
  selected,
  isActive,
  userId,
  onSuccess,
}: {
  selected: Segment[];
  isActive: boolean;
  userId: string;
  onSuccess: () => void;
}) => {
  showCarterDialog({
    title: isActive ? 'Enable Audience(s) ?' : 'Disable Audience(s) ?',
    content: isActive
      ? `This action will enable ${selected.length} audience(s) in this network`
      : `This action will disable ${selected.length} audience(s) from this network and cannot be used in future targeting.`,
    variant: isActive ? 'information' : 'error',
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-enable' : 'confirm-disable',
        children: isActive ? 'Yes, Enable' : 'Yes, Disable',
        variant: 'primary',
        color: isActive ? undefined : 'negative',
        onClick: () =>
          setSegmentStatus(
            selected.map(segment => segment.id),
            isActive,
            userId,
          )
            .then(() => {
              onSuccess();
              showSnackbar({
                message: isActive ? 'Cohort enabled successfully' : 'Cohort disabled successfully',
                type: 'success',
                testId: 'onsite-cohort-status-update-multiple-message',
              });
            })
            .catch(err => {
              logger.error(err);
            }),
      },
    ],
  });
};

export const getOnsiteCohortBulkActionItems = ({
  selected,
  userId,
  onSuccess,
}: {
  selected: Segment[];
  userId?: string;
  onSuccess: () => void;
}): MoreMenuItem[] => {
  if (!selected.length || !userId) return [];

  if (selected.every(item => item.isActive)) {
    return [
      {
        id: 'disable-audiences',
        label: 'Disable Audience',
        variant: 'danger',
        onClick: () => showBulkUpdateSegmentStatusDialog({ selected, isActive: false, userId, onSuccess }),
      },
    ];
  }

  if (selected.every(item => !item.isActive)) {
    return [
      {
        id: 'enable-audiences',
        label: 'Enable Audience',
        variant: 'brand',
        onClick: () => showBulkUpdateSegmentStatusDialog({ selected, isActive: true, userId, onSuccess }),
      },
    ];
  }

  return [];
};

type TGetOnsiteCohortColumns = {
  hasAudienceEditAccess?: boolean;
  onViewDetails: (segment: Segment) => void;
  showStatusConfirmation?: (segment: Segment, isActive: boolean) => void;
};

const getOnsiteCohortColumns = ({
  hasAudienceEditAccess,
  onViewDetails,
  showStatusConfirmation,
}: TGetOnsiteCohortColumns) => {
  const columnHelper = createColumnHelper<Segment>();

  const columns: ColumnDef<Segment, any>[] = [
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" truncate length={30}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'source',
      header: 'Source',
      enableSorting: false,
      cell: ({ row }) => (
        <Typography variant="body-medium">{row.original.type === AudienceType.CSV ? 'CSV' : 'Snowflake'}</Typography>
      ),
    }),
    columnHelper.accessor('type', {
      header: 'Type',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" truncate>
          {getTypeLabel(getValue())}
        </Typography>
      ),
    }),
    columnHelper.accessor('isActive', {
      header: 'Status',
      enableSorting: false,
      size: 120,
      cell: ({ getValue }) => {
        const isActive = getValue();
        const label = isActive ? StatusType.Active : StatusType.Inactive;
        return <Chip label={convertToTitleCase(label)} intent={getStatusChipIntent(isActive)} />;
      },
    }),
    columnHelper.accessor('executionStatus', {
      header: 'Execution Status',
      enableSorting: false,
      cell: ({ getValue }) => {
        const status = getValue();
        return (
          <Chip label={convertToTitleCase(getExecutionStatusLabel(status))} intent={getExecutionStatusIntent(status)} />
        );
      },
    }),
    columnHelper.accessor('lastSync', {
      header: 'Last Sync',
      enableSorting: false,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <DateTime date={value} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <Typography variant="body-medium">---</Typography>
        );
      },
    }),
    columnHelper.accessor('lastSuccessfulSync', {
      header: 'Last Successful Sync',
      enableSorting: false,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <DateTime date={value} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <Typography variant="body-medium">---</Typography>
        );
      },
    }),
    columnHelper.accessor('advertisersList', {
      header: 'Advertiser Access',
      enableSorting: false,
      cell: ({ row }) => {
        if (row.original.isOpenToAll) {
          return <Typography variant="body-medium">All</Typography>;
        }
        const advertisers = row.original.advertisersList ?? [];
        return <OverflowList items={advertisers} getLabel={item => item.name} variant="body-medium" noWrap />;
      },
    }),
    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('percent_data', {
      header: '% of Data Points',
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="--" mode="percentage" variant="body-medium" />
      ),
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Options',
      enableSorting: false,
      size: 100,
      cell: ({ row }) => {
        const segment = row.original;
        const options: MoreMenuItem[] = [];

        if (hasAudienceEditAccess) {
          options.push({
            id: 'edit-audience',
            label: 'Edit Audience',
            disabled: isOnsiteCohortEditDisabled(segment),
            onClick: () => {
              router.push(`${ROUTES.AUDIENCE.EDIT}/${segment.id}`);
            },
          });
          if (segment.isActive) {
            options.push({
              id: 'disable-audience',
              label: 'Disable Audience',
              variant: 'danger',
              onClick: () => showStatusConfirmation?.(segment, false),
            });
          } else {
            options.push({
              id: 'enable-audience',
              label: 'Enable Audience',
              variant: 'success',
              onClick: () => showStatusConfirmation?.(segment, true),
            });
          }
        }

        options.push({
          id: 'view-details',
          label: 'View Details',
          onClick: () => onViewDetails(segment),
        });

        return <MoreMenu items={options} />;
      },
    }),
  ];

  return columns;
};

export const useOnsiteCohortListHelper = ({ onViewDetails }: { onViewDetails: (segment: Segment) => void }) => {
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateMultipleFilterQueries } = useQueryHelper();
  const { user, permission } = useUser();
  const hasAudienceEditAccess = Boolean(permission?.AUDIENCE_KEYS_VALUES.fullAccess);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'typeId', defaultValue: 'all' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const columns = getOnsiteCohortColumns({
    hasAudienceEditAccess,
    onViewDetails,
    showStatusConfirmation: (segment, isActive) => {
      if (!user?.id) return;
      showUpdateSegmentStatusDialog({
        segment,
        isActive,
        userId: user.id,
        onSuccess: () => mutate(),
      });
    },
  });

  const apiSort = getSegmentApiSort(filters.sortBy as string, filters.sortType as string);
  const tableSort = `${filters.sortType === '+' ? '+' : '-'}${filters.sortBy || 'createdAt'}`;

  const { data, isLoading, isValidating, mutate } = useSWR(
    {
      key: 'onsite-cohorts-list',
      filters,
      apiSort,
      userId: user?.id,
    },
    (payload): Promise<{ data: Segment[]; count: number }> => {
      const { pageNo, pageSize, search, statusId: status, typeId: type } = payload.filters;
      const activeFlag = status === StatusType.Active ? 'true' : 'false';
      const segmentStatus = status !== 'all' ? `eq:${activeFlag}` : '';
      const segmentType = type !== 'all' ? `eq:${type}` : '';
      return getSegments(
        Number(pageNo),
        Number(pageSize),
        search ?? '',
        payload.apiSort,
        segmentStatus,
        segmentType,
        payload.userId ?? '',
        { silent: true },
      ) as Promise<{ data: Segment[]; count: number }>;
    },
  );

  const handleSearch = (search: string) => {
    updateRegularQuery({ search });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getOnsiteCohortFilterUpdates({ value }));
  };

  const handlePaginationChange = (nextState: TablePaginationState) => {
    const { pageNo, pageSize, sort } = nextState;
    const sortBy = sort?.[0]?.id ?? 'createdAt';
    const sortType = sort?.[0]?.desc ? '-' : '+';
    updateRegularQuery({ pageNo: Number(pageNo), pageSize: Number(pageSize), sortBy, sortType }, { resetPage: false });
  };

  return {
    filters,
    hasAudienceEditAccess,
    userId: user?.id,
    filterGroups: getOnsiteCohortFilterGroups(),
    filterValue: getOnsiteCohortFilterValue({ getFilterQuery }),
    actions: {
      handleSearch,
      handleFilterChange,
      refetch: mutate,
    },
    table: {
      loading: isLoading || isValidating,
      columns,
      list: data?.data ?? [],
      pagination: {
        pageNo: Number(filters.pageNo),
        pageSize: Number(filters.pageSize),
        totalCount: Number(data?.count ?? 0),
        sort: parseTableSort(tableSort),
      },
      handlePaginationChange,
    },
  };
};
