import React from 'react';
import { Checkbox, Typography, carterColors, createColumnHelper, type ColumnDef } from 'carter-dsl';
import {
  formatConfirmDateChip,
} from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';
import confirmStyles from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.module.scss';
import {
  getPendingAdItemDateDisplay,
  PendingDateAdItemRow,
} from './republish-pending-changes.helper';

export type RepublishDateChangesTableOptions = {
  allAdItemsSelected: boolean;
  isRowSelected: (row: PendingDateAdItemRow) => boolean;
  onApplyAll: (checked: boolean) => void;
  onRowToggle: (row: PendingDateAdItemRow, checked: boolean) => void;
  timeZone?: string;
  getAdItemDisplayDates: (row: PendingDateAdItemRow) => { start?: string | null; end?: string | null };
};

const DateRangeChips: React.FC<{
  start?: string | null;
  end?: string | null;
  timeZone?: string;
}> = ({ start, end, timeZone }) => (
  <div className={confirmStyles.date_range_row}>
    <span className={confirmStyles.date_chip}>{formatConfirmDateChip(start, timeZone)}</span>
    <span className={confirmStyles.date_chip_arrow} aria-hidden>
      →
    </span>
    <span className={confirmStyles.date_chip}>{formatConfirmDateChip(end, timeZone)}</span>
  </div>
);

const columnHelper = createColumnHelper<PendingDateAdItemRow>();

export const getRepublishDateChangesColumns = ({
  allAdItemsSelected,
  isRowSelected,
  onApplyAll,
  onRowToggle,
  timeZone,
  getAdItemDisplayDates,
}: RepublishDateChangesTableOptions): ColumnDef<PendingDateAdItemRow, unknown>[] =>
  [
    columnHelper.display({
      id: 'select',
      header: () => (
        <Checkbox checked={allAdItemsSelected} onCheckedChange={checked => onApplyAll(Boolean(checked))} />
      ),
      meta: { label: 'Select', align: 'center' },
      size: 48,
      minSize: 48,
      maxSize: 48,
      enableSorting: false,
      cell: ({ row }) => (
        <Checkbox
          checked={isRowSelected(row.original)}
          onCheckedChange={checked => onRowToggle(row.original, Boolean(checked))}
        />
      ),
    }),
    columnHelper.accessor('entityName', {
      header: 'Unified Ad Item',
      meta: { label: 'Unified Ad Item', align: 'start' },
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" color={carterColors['text-primary']}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'currentDates',
      header: 'Current dates',
      meta: { label: 'Current dates', align: 'start' },
      enableSorting: false,
      cell: ({ row }) => {
        const { start, end } = getAdItemDisplayDates(row.original);
        if (start && end) {
          return <DateRangeChips start={start} end={end} timeZone={timeZone} />;
        }
        return (
          <Typography variant="body-medium" color={carterColors['text-primary']}>
            {getPendingAdItemDateDisplay(row.original, timeZone)}
          </Typography>
        );
      },
    }),
  ] as ColumnDef<PendingDateAdItemRow, unknown>[];
