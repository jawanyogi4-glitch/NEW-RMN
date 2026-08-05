import { useMemo } from 'react';
import {
  Chip,
  ColumnDef,
  NumericDisplay,
  Typography,
  createColumnHelper,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { LedgerDirection, LedgerEntityType, LedgerEntriesQueryVariables, LedgerEntry, LedgerEventType } from 'types';
import useSWR from 'swr';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import LedgerService from '@/services/ledger/ledger.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { toApiSort } from '@/common/data-table.helper';
import { LEDGER_DIRECTION_OPTIONS, LEDGER_EVENT_TYPE_OPTIONS } from '@/common/picker-options';
import { SelectOption } from '@/types/common';
import { toTitleCase } from '@/common/helpers';

export const DIRECTION_FILTER_ID = 'direction';
export const EVENT_TYPE_FILTER_ID = 'eventType';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

const WALLET_LEDGER_LIST_QUERY_OPTIONS = [
  { key: 'pageNo', defaultValue: 1 },
  { key: 'pageSize', defaultValue: 10 },
  { key: 'directionId' },
  { key: 'eventTypeId' },
  { key: 'search' },
  { key: 'sortBy', defaultValue: 'createdAt' },
  { key: 'sortType', defaultValue: '-' },
  { key: 'startDateId' },
  { key: 'endDateId' },
] as const;

export const getWalletLedgerColumns = () => {
  const columnHelper = createColumnHelper<LedgerEntry>();
  const columns: ColumnDef<LedgerEntry, any>[] = [
    columnHelper.accessor('createdAt', {
      header: 'Timestamp',
      cell: info =>
        info.getValue() ? (
          <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <Typography variant="body-medium">--</Typography>
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('correlationId', {
      header: 'Ref ID',
      cell: info => <Chip label={info.getValue() ?? '--'} intent="neutral" size="small" />,
      enableSorting: false,
    }),
    columnHelper.accessor('description', {
      header: 'Description',
      cell: info => (
        <Typography variant="body-medium" length={40}>
          {info.getValue() ?? '--'}
        </Typography>
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('eventType', {
      header: 'Method',
      cell: info => {
        const eventType = LEDGER_EVENT_TYPE_OPTIONS.find(option => option.value === info.getValue());
        return <Typography variant="body-medium">{eventType?.label ?? '--'}</Typography>;
      },
      enableSorting: false,
    }),
    columnHelper.accessor('direction', {
      header: 'Type',
      cell: info => {
        const direction = info.getValue();
        const isDebit = direction === LedgerDirection.Debit;
        return (
          <Chip
            label={toTitleCase(direction ?? '') || '--'}
            intent={isDebit ? 'negative' : 'positive'}
            size="small"
          />
        );
      },
      enableSorting: false,
    }),
    columnHelper.accessor('amount', {
      header: 'Amount',
      cell: info => {
        const isDebit = info.row.original.direction === LedgerDirection.Debit;
        return (
          <NumericDisplay
            value={info.getValue()}
            fallback="$0"
            trimTo={2}
            showTooltip
            signed={isDebit ? 'negative' : 'positive'}
            variant="body-medium"
          />
        );
      },
      enableSorting: false,
    }),
  ];

  return columns;
};

export const getWalletLedgerFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'ledger-filters',
    filters: [
      {
        id: DIRECTION_FILTER_ID,
        label: 'Type',
        selectionMode: 'single',
        list: {
          options: LEDGER_DIRECTION_OPTIONS.map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: false },
        },
      },
      {
        id: EVENT_TYPE_FILTER_ID,
        label: 'Method',
        selectionMode: 'single',
        list: {
          options: LEDGER_EVENT_TYPE_OPTIONS.map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: true, placeholder: 'Search method' },
        },
      },
    ],
  },
];

export const getWalletLedgerFilterValue = (getFilterQuery: (key: string) => FilterQueryValue): TableFilterValue => {
  const value: TableFilterValue = {};

  const direction = getFilterQuery(DIRECTION_FILTER_ID);
  const directionValue = !Array.isArray(direction) ? direction?.value : undefined;
  if (directionValue) {
    value[DIRECTION_FILTER_ID] = [directionValue];
  }

  const eventType = getFilterQuery(EVENT_TYPE_FILTER_ID);
  const eventTypeValue = !Array.isArray(eventType) ? eventType?.value : undefined;
  if (eventTypeValue) {
    value[EVENT_TYPE_FILTER_ID] = [eventTypeValue];
  }

  return value;
};

export const getWalletLedgerFilterUpdates = (
  value: TableFilterValue,
): Array<{ key: string; value: { label: string; value: string } | Array<{ label: string; value: string }> }> => {
  const selectedDirection = value[DIRECTION_FILTER_ID]?.[0];
  const directionOption = LEDGER_DIRECTION_OPTIONS.find(option => option.value === selectedDirection);

  const selectedEventType = value[EVENT_TYPE_FILTER_ID]?.[0];
  const eventTypeOption = LEDGER_EVENT_TYPE_OPTIONS.find(option => option.value === selectedEventType);

  return [
    {
      key: DIRECTION_FILTER_ID,
      value: directionOption ? { label: directionOption.label, value: directionOption.value } : [],
    },
    {
      key: EVENT_TYPE_FILTER_ID,
      value: eventTypeOption ? { label: eventTypeOption.label, value: eventTypeOption.value } : [],
    },
  ];
};

type TUseWalletLedgerListOptions = {
  walletId: string;
};

export const useWalletLedgerList = (options: TUseWalletLedgerListOptions) => {
  const ledgerService = useMemo(() => new LedgerService(), []);
  const { getQueriesForAPI } = useQueryHelper();

  const filters = getQueriesForAPI(WALLET_LEDGER_LIST_QUERY_OPTIONS);

  const ledgerQueryParam: LedgerEntriesQueryVariables = {
    page: Number(filters.pageNo),
    pageSize: Number(filters.pageSize),
    filters: {
      entityId: options.walletId,
      entityType: LedgerEntityType.Wallet,
      direction: filters.directionId as LedgerDirection,
      eventTypes: filters.eventTypeId ? [filters.eventTypeId as LedgerEventType] : undefined,
      ...(filters.search && { search: filters.search }),
      startDate: filters.startDateId ? filters.startDateId : undefined,
      endDate: filters.endDateId ? filters.endDateId : undefined,
    },
    sort: toApiSort([{ id: filters.sortBy as string, desc: filters.sortType === '-' }]),
  };

  const { data, isLoading, isValidating } = useSWR(
    options.walletId
      ? {
          key: 'ledgerEntries',
          filters: ledgerQueryParam,
        }
      : null,
    payload => ledgerService.getLedgerEntries(payload.filters, { silent: true }),
  );

  return {
    table: {
      list: data?.ledgerEntries?.content ?? [],
      pagination: {
        pageNo: Number(filters.pageNo),
        pageSize: Number(filters.pageSize),
        totalCount: data?.ledgerEntries?.totalCount ?? 0,
        sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
      },
    },
    isLoading: isLoading || isValidating,
  };
};
