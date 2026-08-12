import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Table, TextField, Typography, createColumnHelper, type ColumnDef } from 'carter-dsl';
import { CarterCheckbox, carterColors } from 'shyftlabs-dsl';
import { CircleCheck, Clock, TriangleAlert, Wallet } from 'lucide-react';
import { budgetDivideByHundred } from '@/common/social.helper';
import UnifiedEditConfirmDialog from './unified-edit-confirm-dialog.component';
import {
  areBudgetDecreaseRowsValid,
  areBudgetIncreaseRowsValid,
  buildBudgetDecreaseBulkUpdates,
  buildBudgetIncreaseBulkUpdates,
  buildBudgetIncreaseModalRows,
  buildBudgetModalRows,
  formatCurrencyDisplay,
  getAdItemCurrentBudgetDisplay,
  getBudgetDeltaDisplay,
  hasBudgetIncreased,
  isBudgetIncreaseFullyAllocated,
  sumBudgetAllocations,
} from './unified-edit-confirm.helper';
import {
  CampaignBudgetAdItemRow,
  CampaignBudgetModalConfirmPayload,
  UnifiedEditConfirmAdItem,
} from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

type ConfirmBudgetUpdateModalProps = {
  open: boolean;
  adItems: UnifiedEditConfirmAdItem[];
  previousBudgetCents: number;
  nextBudgetDisplay: number;
  currency?: string;
  onCancel: () => void;
  onConfirm: (payload: CampaignBudgetModalConfirmPayload) => void;
  isConfirming?: boolean;
};

type BudgetSummaryRow = {
  id: string;
  previousDisplay: number;
  nextBudgetDisplay: number;
  budgetDelta: number;
};

const ConfirmBudgetUpdateModal: React.FC<ConfirmBudgetUpdateModalProps> = ({
  open,
  adItems,
  previousBudgetCents,
  nextBudgetDisplay,
  currency = 'USD',
  onCancel,
  onConfirm,
  isConfirming,
}) => {
  const [rows, setRows] = useState<CampaignBudgetAdItemRow[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);

  const isIncrease = hasBudgetIncreased(nextBudgetDisplay, previousBudgetCents);
  const previousDisplay = budgetDivideByHundred(previousBudgetCents);
  const budgetDelta = getBudgetDeltaDisplay(nextBudgetDisplay, previousBudgetCents);
  const allocated = sumBudgetAllocations(rows);

  useEffect(() => {
    if (!open) return;
    setRows(isIncrease ? buildBudgetIncreaseModalRows(adItems) : buildBudgetModalRows(adItems));
    setAcknowledged(false);
  }, [open, adItems, isIncrease]);

  const isValid = useMemo(() => {
    if (isIncrease) {
      return areBudgetIncreaseRowsValid(rows, budgetDelta);
    }
    return acknowledged && areBudgetDecreaseRowsValid(rows, nextBudgetDisplay);
  }, [acknowledged, budgetDelta, isIncrease, nextBudgetDisplay, rows]);

  const isFullyAllocated = isIncrease && isBudgetIncreaseFullyAllocated(rows, budgetDelta);

  const handleAllocationChange = useCallback((id: string, value: string) => {
    const numeric = Number(value);
    setRows(prev =>
      prev.map(row => (row.id === id ? { ...row, allocation: Number.isFinite(numeric) ? numeric : 0 } : row)),
    );
  }, []);

  const totalSpend = useMemo(
    () => rows.reduce((sum, row) => sum + budgetDivideByHundred(Number(row.spend ?? 0)), 0),
    [rows],
  );

  const totalAllocatedBudget = useMemo(
    () => rows.reduce((sum, row) => sum + getAdItemCurrentBudgetDisplay(row), 0),
    [rows],
  );

  const budgetSummaryData = useMemo<BudgetSummaryRow[]>(
    () => [
      {
        id: 'budget-summary',
        previousDisplay,
        nextBudgetDisplay,
        budgetDelta,
      },
    ],
    [budgetDelta, nextBudgetDisplay, previousDisplay],
  );

  const budgetSummaryColumns = useMemo(() => {
    const columnHelper = createColumnHelper<BudgetSummaryRow>();
    return [
      columnHelper.accessor('nextBudgetDisplay', {
        id: 'totalBudget',
        header: 'Total Budget',
        meta: { label: 'Total Budget', align: 'start' },
        size: 280,
        enableSorting: false,
        cell: ({ row }) => (
          <span className={styles.budget_value}>
            <span className={styles.budget_old}>{formatCurrencyDisplay(row.original.previousDisplay, currency)}</span>
            <span className={styles.budget_arrow} aria-hidden>
              →
            </span>
            <span className={isIncrease ? styles.budget_new_value : styles.budget_new}>
              {formatCurrencyDisplay(row.original.nextBudgetDisplay, currency)}
            </span>
          </span>
        ),
      }),
      columnHelper.accessor('budgetDelta', {
        id: 'budgetDelta',
        header: isIncrease ? 'Increase by' : 'Reduce by',
        meta: { label: isIncrease ? 'Increase by' : 'Reduce by', align: 'start' },
        size: 280,
        enableSorting: false,
        cell: ({ getValue }) => (
          <span className={isIncrease ? styles.increase_by : styles.reduce_by}>
            {formatCurrencyDisplay(getValue(), currency)}
          </span>
        ),
      }),
    ] as ColumnDef<BudgetSummaryRow, unknown>[];
  }, [currency, isIncrease]);

  const columns = useMemo(() => {
    const columnHelper = createColumnHelper<CampaignBudgetAdItemRow>();
    return [
      columnHelper.accessor('name', {
        header: 'Unified Ad Item',
        meta: { label: 'Unified Ad Item', align: 'start' },
        enableSorting: false,
        footer: () => <Typography variant="body-strong">Total</Typography>,
        cell: ({ getValue }) => <Typography variant="body-medium">{getValue()}</Typography>,
      }),
      columnHelper.accessor(row => getAdItemCurrentBudgetDisplay(row), {
        id: 'allocatedBudget',
        header: 'Allocated Budget',
        meta: { label: 'Allocated Budget', align: 'start' },
        size: 140,
        minSize: 140,
        maxSize: 140,
        enableSorting: false,
        footer: () => (
          <Typography variant="body-medium">{formatCurrencyDisplay(totalAllocatedBudget, currency)}</Typography>
        ),
        cell: ({ getValue }) => (
          <Typography variant="body-medium">{formatCurrencyDisplay(getValue(), currency)}</Typography>
        ),
      }),
      columnHelper.accessor(row => budgetDivideByHundred(Number(row.spend ?? 0)), {
        id: 'spend',
        header: 'Spend',
        meta: { label: 'Spend', align: 'start' },
        size: 100,
        minSize: 100,
        maxSize: 100,
        enableSorting: false,
        footer: () => <Typography variant="body-medium">{formatCurrencyDisplay(totalSpend, currency)}</Typography>,
        cell: ({ getValue }) => (
          <Typography variant="body-medium">{formatCurrencyDisplay(getValue(), currency)}</Typography>
        ),
      }),
      columnHelper.accessor('allocation', {
        header: 'Budget Allocation',
        meta: { label: 'Budget Allocation', align: 'start' },
        size: 148,
        minSize: 148,
        maxSize: 148,
        enableSorting: false,
        footer: () => (
          <TextField
            className={styles.allocation_input}
            inputClassName={styles.allocation_input_field}
            type="text"
            value={String(allocated ?? 0)}
            disabled
            leadingIcon={
              <span className={styles.currency_adornment} aria-hidden>
                $
              </span>
            }
          />
        ),
        cell: ({ row, getValue }) => (
          <TextField
            className={styles.allocation_input}
            inputClassName={styles.allocation_input_field}
            type="text"
            inputMode="decimal"
            value={String(getValue() ?? 0)}
            onChange={e => handleAllocationChange(row.original.id, e.target.value.replace(/[^\d.]/g, ''))}
            leadingIcon={
              <span className={styles.currency_adornment} aria-hidden>
                $
              </span>
            }
          />
        ),
      }),
    ] as ColumnDef<CampaignBudgetAdItemRow, unknown>[];
  }, [allocated, currency, handleAllocationChange, totalAllocatedBudget, totalSpend]);

  const handleConfirm = () => {
    const adItemUpdates = isIncrease ? buildBudgetIncreaseBulkUpdates(rows) : buildBudgetDecreaseBulkUpdates(rows);
    onConfirm({ adItemUpdates });
  };

  return (
    <UnifiedEditConfirmDialog
      open={open}
      icon={<Wallet size={20} color={carterColors['brand-500']} />}
      title="Confirm budget update"
      variant="neutral"
      onCancel={onCancel}
      onConfirm={handleConfirm}
      confirmDisabled={!isValid}
      isConfirming={isConfirming}
      width="lg"
    >
      <div className={styles.budget_modal_content}>
        <div className={styles.budget_summary}>
          <Table
            columns={budgetSummaryColumns}
            data={budgetSummaryData}
            getRowId={row => row.id}
            hidePagination
            embedded
          />
        </div>

        {isIncrease ? (
          <div className={styles.allocation_badge_row}>
            <Badge status="brand" emphasis="subtle" size="medium" showLeadingIcon icon={<CircleCheck size={12} />}>
              Available to allocate to Ad Item (Optional)
            </Badge>
          </div>
        ) : (
          <>
            <div className={`${styles.footer_banner} ${styles.warning}`}>
              <TriangleAlert size={16} />
              Reduce each ad item&apos;s budget to match the new total budget. (Required)
            </div>
            <div className={styles.apply_all_row}>
              <CarterCheckbox
                checked={acknowledged}
                onChange={({ target }) => setAcknowledged(Boolean(target.checked))}
                label="Reduce individual items budget to match the new total budget (Required)"
              />
            </div>
          </>
        )}

        <div className={styles.table_wrap}>
          <Table
            columns={columns}
            data={rows}
            getRowId={row => row.id}
            hidePagination
            stickyHeader
            maxHeight={300}
            showSummaryRow={rows.length > 0}
            embedded
            fallback={{
              title: 'No ad items found',
              description: 'Add ad items to this campaign to distribute budget.',
            }}
          />
        </div>

        <div className={styles.allocation_footer}>
          {isIncrease ? (
            <Badge
              status={isFullyAllocated ? 'positive' : allocated > budgetDelta ? 'negative' : 'brand'}
              emphasis="subtle"
              size="medium"
              showLeadingIcon
              icon={
                isFullyAllocated ? (
                  <CircleCheck size={12} />
                ) : allocated > budgetDelta ? (
                  <TriangleAlert size={12} />
                ) : (
                  <Clock size={12} />
                )
              }
            >
              {isFullyAllocated
                ? 'Fully allocated and each ad item stays at or above what it\u2019s already spent.'
                : allocated > budgetDelta
                ? `Allocated ${formatCurrencyDisplay(
                    allocated,
                    currency,
                  )} exceeds the increase of ${formatCurrencyDisplay(budgetDelta, currency)}.`
                : `Allocated ${formatCurrencyDisplay(allocated, currency)} of ${formatCurrencyDisplay(
                    budgetDelta,
                    currency,
                  )} available to distribute.`}
            </Badge>
          ) : (
            <div
              className={`${styles.footer_banner} ${
                Number(allocated.toFixed(2)) === Number(Number(nextBudgetDisplay || 0).toFixed(2))
                  ? styles.success
                  : styles.warning
              }`}
            >
              {Number(allocated.toFixed(2)) === Number(Number(nextBudgetDisplay || 0).toFixed(2)) ? (
                <CircleCheck size={16} />
              ) : (
                <TriangleAlert size={16} />
              )}
              Allocated across ad items: {formatCurrencyDisplay(allocated, currency)} of{' '}
              {formatCurrencyDisplay(nextBudgetDisplay, currency)}.
            </div>
          )}
        </div>
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default ConfirmBudgetUpdateModal;
