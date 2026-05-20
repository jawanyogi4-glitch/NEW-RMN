import { Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { LedgerDirection, LedgerEntityType, LedgerEntriesQueryVariables, LedgerEntry } from 'types';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { DATE_FORMAT } from '@/common/constants';
import { LEDGER_EVENT_TYPE_OPTIONS } from '@/common/picker-options';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import LedgerService from '@/services/ledger/ledger.service';

export const getAdItemLedgerColumns = () => {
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
      cell: info => <Typography trimLength={40}>{info.getValue()}</Typography>,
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

type TUseAdItemLedgerListOptions = {
  adItemId: string;
};

export const useAdItemLedgerList = (options: TUseAdItemLedgerListOptions) => {
  const ledgerService = useMemo(() => new LedgerService(), []);

  const [ledgerFilters, setLedgerFilters] = useState<LedgerEntriesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      entityId: options.adItemId,
      entityType: LedgerEntityType.AdItem,
    },
  });

  const { data, isLoading, isValidating } = useSWR(
    options.adItemId
      ? {
          key: 'ledgerEntries',
          filters: ledgerFilters,
        }
      : null,
    payload => ledgerService.getLedgerEntries(payload.filters, { silent: true }),
  );

  return {
    table: {
      list: data?.ledgerEntries?.content ?? [],
      pagination: {
        pageNo: Number(ledgerFilters.page),
        pageSize: Number(ledgerFilters.pageSize),
        totalCount: data?.ledgerEntries?.totalCount ?? 0,
        sort: ledgerFilters.sort
          ? [{ id: ledgerFilters.sort.slice(1), desc: ledgerFilters.sort[0] === '-' }]
          : undefined,
      },
      handlePagination: (pageNo: number, pageSize: number, sort: Array<{ desc: boolean; id: string }>) => {
        setLedgerFilters(prev => ({
          ...prev,
          page: pageNo,
          pageSize,
          sort: sort?.[0]?.id ? `${sort[0].desc ? '-' : '+'}${sort[0].id}` : undefined,
        }));
      },
    },
    isLoading: isLoading || isValidating,
  };
};
