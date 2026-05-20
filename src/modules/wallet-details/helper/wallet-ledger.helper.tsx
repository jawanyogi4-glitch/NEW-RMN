import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { LedgerDirection, LedgerEntityType, LedgerEntriesQueryVariables, LedgerEntry, LedgerEventType } from 'types';
import useSWR from 'swr';
import { DATE_FORMAT } from '@/common/constants';
import { createFilterManager } from '@/common/helpers/filter-helper';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import LedgerService from '@/services/ledger/ledger.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { toApiSort } from '@/common/data-table.helper';
import { LEDGER_EVENT_TYPE_OPTIONS } from '@/common/picker-options';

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
  const columns: ColumnDef<LedgerEntry, any>[] = [];
  columns.push(
    columnHelper.accessor('createdAt', {
      header: 'Timestamp',
      enableHiding: false,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('correlationId', {
      header: 'Ref ID',
      enableHiding: false,
      enableSorting: false,
      cell: info => <Chip disabled label={info.getValue()} />,
    }),
    columnHelper.accessor('description', {
      header: 'Description',
      enableHiding: false,
      enableSorting: false,
      cell: info => <Typography>{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('eventType', {
      header: 'Method',
      enableHiding: false,
      enableSorting: false,
      cell: info => {
        const eventType = LEDGER_EVENT_TYPE_OPTIONS.find(option => option.value === info.getValue());
        return <Typography>{eventType?.label}</Typography>;
      },
    }),
    columnHelper.accessor('direction', {
      header: 'Type',
      enableHiding: false,
      enableSorting: false,
      cell: info => (
        <StatusChip label={info.getValue()} variant={info.getValue() === LedgerDirection.Debit ? 'denied' : 'active'} />
      ),
    }),
    columnHelper.accessor('amount', {
      header: 'Amount',
      enableHiding: false,
      enableSorting: false,
      cell: info => {
        const isDebit = info.row.original.direction === LedgerDirection.Debit;
        return (
          <NumericHelper
            value={info.getValue()}
            showTooltip
            fallback="$0"
            config={{
              trimTo: 2,
              signed: isDebit ? 'negative' : 'positive',
            }}
          />
        );
      },
    }),
  );
  return columns;
};

const WALLET_LEDGER_FILTER_CONFIGS = [
  { key: 'direction', mode: 'single' as const },
  { key: 'eventType', mode: 'single' as const },
  { key: 'startDate', mode: 'single' as const },
  { key: 'endDate', mode: 'single' as const },
];

export const useWalletLedgerFilterManager = () => {
  const router = useRouter();
  const { getFilterQuery, getQueriesForAPI } = useQueryHelper();

  const filters = getQueriesForAPI(WALLET_LEDGER_LIST_QUERY_OPTIONS);
  const filterManager = createFilterManager(getFilterQuery, WALLET_LEDGER_FILTER_CONFIGS, filters, undefined, router);

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {});

  return {
    clearAllFilters,
    filterManager,
  };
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
      search: filters.search,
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
