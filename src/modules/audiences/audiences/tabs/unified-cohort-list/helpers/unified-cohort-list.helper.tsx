import { useMemo } from 'react';
import useSWR from 'swr';
import router from 'next/router';
import {
  Chip,
  ColumnDef,
  createColumnHelper,
  MoreMenu,
  OverflowList,
  Typography,
  showSnackbar,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
  type TablePaginationState,
} from 'carter-dsl';
import { BackgroundJobStatusType, OffsiteCohort, StatusType } from 'types';
import { useQueryHelper, type FilterQueryValue, type FilterUpdate } from '@/common/query-helper.hook';
import ROUTES from '@/common/routes';
import { getStatusChipIntent } from '@/common/status-chip.helper';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import ChannelList from '@/components/channel-list/channel-list.component';
import { DATE_FORMAT, PlatformScope } from '@/common/constants';
import { parseTableSort } from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { showCarterDialog } from '@/redux/actions';
import AudienceService from '@/services/audience/audience.service';
import logger from '@/common/logger';

const STATUS_FILTER_ID = 'status';
const STATUS_QUERY_KEY = 'statusId';

const STATUS_OPTIONS = [
  { label: 'Active', value: StatusType.Active },
  { label: 'Inactive', value: StatusType.Inactive },
];

export const isUnifiedCohortEditDisabled = (cohort?: OffsiteCohort | null) =>
  cohort?.backgroundJob?.status === BackgroundJobStatusType.InProgress;

const getUnifiedCohortFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'unified-cohort-filters',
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
    ],
  },
];

const getUnifiedCohortFilterValue = ({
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

  return value;
};

const getUnifiedCohortFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedStatus = value[STATUS_FILTER_ID]?.[0];

  return [
    {
      key: STATUS_QUERY_KEY,
      value: selectedStatus ? { label: '', value: selectedStatus } : [],
      queryStyle: 'short',
    },
    {
      key: `${STATUS_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

const showUpdateOffsiteCohortStatusDialog = ({
  cohort,
  isActive,
  audienceService,
  onSuccess,
}: {
  cohort: OffsiteCohort;
  isActive: boolean;
  audienceService: AudienceService;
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
          audienceService
            .updateOffsiteCohortStatus({ id: cohort.id, isActive })
            .then(() => {
              onSuccess();
              showSnackbar({
                message: isActive ? 'Cohort enabled successfully' : 'Cohort disabled successfully',
                type: 'success',
                testId: 'unified-cohort-status-update-message',
              });
            })
            .catch(err => {
              logger.error(err);
            }),
      },
    ],
  });
};

const showBulkUpdateOffsiteCohortStatusDialog = ({
  selected,
  isActive,
  audienceService,
  onSuccess,
}: {
  selected: OffsiteCohort[];
  isActive: boolean;
  audienceService: AudienceService;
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
          audienceService
            .updateMultipleOffsiteCohortStatus(selected.map(cohort => ({ id: cohort.id, isActive })))
            .then(() => {
              onSuccess();
              showSnackbar({
                message: isActive ? 'Cohort enabled successfully' : 'Cohort disabled successfully',
                type: 'success',
                testId: 'unified-cohort-status-update-multiple-message',
              });
            })
            .catch(err => {
              logger.error(err);
            }),
      },
    ],
  });
};

export const getUnifiedCohortBulkActionItems = ({
  selected,
  audienceService,
  onSuccess,
}: {
  selected: OffsiteCohort[];
  audienceService: AudienceService;
  onSuccess: () => void;
}): MoreMenuItem[] => {
  if (!selected.length) return [];

  if (selected.every(item => item.isActive)) {
    return [
      {
        id: 'disable-audiences',
        label: 'Disable Audience',
        variant: 'danger',
        onClick: () =>
          showBulkUpdateOffsiteCohortStatusDialog({ selected, isActive: false, audienceService, onSuccess }),
      },
    ];
  }

  if (selected.every(item => !item.isActive)) {
    return [
      {
        id: 'enable-audiences',
        label: 'Enable Audience',
        variant: 'brand',
        onClick: () =>
          showBulkUpdateOffsiteCohortStatusDialog({ selected, isActive: true, audienceService, onSuccess }),
      },
    ];
  }

  return [];
};

type TGetUnifiedCohortColumns = {
  hasAudienceEditAccess?: boolean;
  onViewDetails: (cohort: OffsiteCohort) => void;
  showStatusConfirmation?: (cohort: OffsiteCohort, isActive: boolean) => void;
};

const getUnifiedCohortColumns = ({
  hasAudienceEditAccess,
  onViewDetails,
  showStatusConfirmation,
}: TGetUnifiedCohortColumns) => {
  const columnHelper = createColumnHelper<OffsiteCohort>();

  const columns: ColumnDef<OffsiteCohort, any>[] = [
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
      id: 'channels',
      header: 'Channels',
      enableSorting: false,
      cell: ({ row }) => (
        <ChannelList
          channels={(row.original.channels ?? []).map(channel => ({
            name: channel.name,
            icon: channel.logoUrl as string,
          }))}
        />
      ),
    }),
    columnHelper.accessor('isActive', {
      header: 'Status',
      enableSorting: false,
      size: 120,
      cell: ({ getValue }) => {
        const isActive = getValue();
        const label = isActive ? StatusType.Active : StatusType.Inactive;
        return <Chip label={label} intent={getStatusChipIntent(isActive)} />;
      },
    }),
    columnHelper.display({
      id: 'advertiserAccess',
      header: 'Advertiser Access',
      enableSorting: false,
      cell: ({ row }) => {
        if (row.original.isOpenToAll) {
          return <Typography variant="body-medium">All</Typography>;
        }
        const advertisers = row.original.advertiserList ?? [];
        return (
          <OverflowList items={advertisers} getLabel={item => item.advertiserName ?? ''} variant="body-medium" noWrap />
        );
      },
    }),
    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Options',
      enableSorting: false,
      size: 100,
      cell: ({ row }) => {
        const cohort = row.original;
        const options: MoreMenuItem[] = [
          {
            id: 'view-details',
            label: 'View Details',
            onClick: () => onViewDetails(cohort),
          },
        ];

        if (hasAudienceEditAccess) {
          options.push({
            id: 'edit-audience',
            label: 'Edit Audience',
            disabled: isUnifiedCohortEditDisabled(cohort),
            onClick: () => {
              router.push({
                pathname: `${ROUTES.AUDIENCE.EDIT}/${cohort.id}`,
                query: { destination: PlatformScope.OffSite },
              });
            },
          });

          if (cohort.isActive) {
            options.push({
              id: 'disable-audience',
              label: 'Disable Audience',
              variant: 'danger',
              onClick: () => showStatusConfirmation?.(cohort, false),
            });
          } else {
            options.push({
              id: 'enable-audience',
              label: 'Enable Audience',
              variant: 'success',
              onClick: () => showStatusConfirmation?.(cohort, true),
            });
          }
        }

        return <MoreMenu items={options} />;
      },
    }),
  ];

  return columns;
};

export const useUnifiedCohortListHelper = ({ onViewDetails }: { onViewDetails: (cohort: OffsiteCohort) => void }) => {
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateMultipleFilterQueries } = useQueryHelper();
  const { permission } = useUser();
  const hasAudienceEditAccess = Boolean(permission?.AUDIENCE_KEYS_VALUES.fullAccess);
  const audienceService = useMemo(() => new AudienceService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const columns = getUnifiedCohortColumns({
    hasAudienceEditAccess,
    onViewDetails,
    showStatusConfirmation: (cohort, isActive) =>
      showUpdateOffsiteCohortStatusDialog({
        cohort,
        isActive,
        audienceService,
        onSuccess: () => mutate(),
      }),
  });

  const sortString = `${filters.sortType === '+' ? '+' : '-'}${filters.sortBy || 'createdAt'}`;

  const { data, isLoading, isValidating, mutate } = useSWR(
    { key: 'unified-cohorts-list', filters, sortString },
    payload => {
      const { pageNo, pageSize, search, statusId } = payload.filters;
      return audienceService.getOffsiteCohorts(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            ...(statusId !== 'all' && { isActive: statusId === StatusType.Active }),
          },
          sort: payload.sortString,
        },
        { silent: true },
      );
    },
  );

  const handleSearch = (search: string) => {
    updateRegularQuery({ search });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getUnifiedCohortFilterUpdates({ value }));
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
    audienceService,
    filterGroups: getUnifiedCohortFilterGroups(),
    filterValue: getUnifiedCohortFilterValue({ getFilterQuery }),
    actions: {
      handleSearch,
      handleFilterChange,
      refetch: mutate,
    },
    table: {
      loading: isLoading || isValidating,
      columns,
      list: (data?.content ?? []).filter((item): item is OffsiteCohort => item != null),
      pagination: {
        pageNo: Number(filters.pageNo),
        pageSize: Number(filters.pageSize),
        totalCount: Number(data?.totalCount ?? 0),
        sort: parseTableSort(sortString),
      },
      handlePaginationChange,
    },
  };
};
