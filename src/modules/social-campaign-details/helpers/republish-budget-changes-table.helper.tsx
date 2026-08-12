import React from 'react';
import { Checkbox, Typography, carterColors, createColumnHelper, type ColumnDef } from 'carter-dsl';
import { budgetDivideByHundred } from '@/common/social.helper';
import { formatCurrencyDisplay } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';
import confirmStyles from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.module.scss';
import { PendingBudgetAdItemRow } from './republish-pending-changes.helper';

export type RepublishBudgetChangesTableOptions = {
  allAdItemsSelected: boolean;
  isRowSelected: (row: PendingBudgetAdItemRow) => boolean;
  onApplyAll: (checked: boolean) => void;
  onRowToggle: (row: PendingBudgetAdItemRow, checked: boolean) => void;
  isIncrease: boolean;
  currency?: string;
};

const columnHelper = createColumnHelper<PendingBudgetAdItemRow>();

export const getRepublishBudgetChangesColumns = ({
  allAdItemsSelected,
  isRowSelected,
  onApplyAll,
  onRowToggle,
  isIncrease,
  currency = 'USD',
}: RepublishBudgetChangesTableOptions): ColumnDef<PendingBudgetAdItemRow, unknown>[] =>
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
      id: 'spend',
      header: 'Spend',
      meta: { label: 'Spend', align: 'start' },
      size: 100,
      minSize: 100,
      maxSize: 100,
      enableSorting: false,
      cell: () => (
        <Typography variant="body-medium" color={carterColors['text-primary']}>
          —
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'budgetAllocation',
      header: 'Budget Allocation',
      meta: { label: 'Budget Allocation', align: 'start' },
      size: 148,
      minSize: 148,
      maxSize: 148,
      enableSorting: false,
      cell: ({ row }) => {
        const previousDisplay = budgetDivideByHundred(row.original.oldValueCents);
        const nextDisplay = budgetDivideByHundred(row.original.newValueCents);

        return (
          <span className={confirmStyles.budget_value}>
            <span className={confirmStyles.budget_old}>{formatCurrencyDisplay(previousDisplay, currency)}</span>
            <span className={confirmStyles.budget_arrow} aria-hidden>
              →
            </span>
            <span className={isIncrease ? confirmStyles.budget_new_value : confirmStyles.budget_new}>
              {formatCurrencyDisplay(nextDisplay, currency)}
            </span>
          </span>
        );
      },
    }),
  ] as ColumnDef<PendingBudgetAdItemRow, unknown>[];

export type BudgetSummaryRow = {
  id: string;
  previousDisplay: number;
  nextBudgetDisplay: number;
  budgetDelta: number;
};

export const getRepublishBudgetSummaryColumns = (
  isIncrease: boolean,
  currency = 'USD',
): ColumnDef<BudgetSummaryRow, unknown>[] => {
  const summaryHelper = createColumnHelper<BudgetSummaryRow>();

  return [
    summaryHelper.accessor('nextBudgetDisplay', {
      id: 'totalBudget',
      header: 'Total Budget',
      meta: { label: 'Total Budget', align: 'start' },
      size: 280,
      enableSorting: false,
      cell: ({ row }) => (
        <span className={confirmStyles.budget_value}>
          <span className={confirmStyles.budget_old}>
            {formatCurrencyDisplay(row.original.previousDisplay, currency)}
          </span>
          <span className={confirmStyles.budget_arrow} aria-hidden>
            →
          </span>
          <span className={isIncrease ? confirmStyles.budget_new_value : confirmStyles.budget_new}>
            {formatCurrencyDisplay(row.original.nextBudgetDisplay, currency)}
          </span>
        </span>
      ),
    }),
    summaryHelper.accessor('budgetDelta', {
      id: 'budgetDelta',
      header: isIncrease ? 'Increase by' : 'Reduce by',
      meta: { label: isIncrease ? 'Increase by' : 'Reduce by', align: 'start' },
      size: 280,
      enableSorting: false,
      cell: ({ getValue }) => (
        <span className={isIncrease ? confirmStyles.increase_by : confirmStyles.reduce_by}>
          {formatCurrencyDisplay(getValue(), currency)}
        </span>
      ),
    }),
  ] as ColumnDef<BudgetSummaryRow, unknown>[];
};
