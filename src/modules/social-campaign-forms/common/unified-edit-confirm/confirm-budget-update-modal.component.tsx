import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Table,
  TextField,
  Typography,
  carterColors,
  createColumnHelper,
  type ColumnDef,
} from 'carter-dsl';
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
  isBudgetDecreaseFullyAllocated,
  isBudgetIncreaseFullyAllocated,
  sumBudgetAllocations,
} from './unified-edit-confirm.helper';
import {
  CampaignBudgetAdItemRow,
  CampaignBudgetModalConfirmPayload,
  UnifiedEditConfirmAdItem,
} from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

/** Column width ratio shared by the ad-items table and custom totals row (180+140+100+148). */
const BUDGET_AD_ITEM_COLUMN_TEMPLATE = '180fr 140fr 100fr 148fr';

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
  const budgetAdItemsCardRef = useRef<HTMLDivElement>(null);

  const isIncrease = hasBudgetIncreased(nextBudgetDisplay, previousBudgetCents);
  const previousDisplay = budgetDivideByHundred(previousBudgetCents);
  const budgetDelta = getBudgetDeltaDisplay(nextBudgetDisplay, previousBudgetCents);
  const allocated = sumBudgetAllocations(rows);

  useEffect(() => {
    if (!open) return;
    setRows(isIncrease ? buildBudgetIncreaseModalRows(adItems) : buildBudgetModalRows(adItems));
  }, [open, adItems, isIncrease]);

  useLayoutEffect(() => {
    if (!open || rows.length === 0) return undefined;

    const card = budgetAdItemsCardRef.current;
    if (!card) return undefined;

    const syncScrollbarGutter = () => {
      const scroll = card.querySelector<HTMLElement>('[class*="scroll_vertical"]');
      if (!scroll) return;
      const gutter = Math.max(0, scroll.offsetWidth - scroll.clientWidth);
      card.style.setProperty('--budget-table-scrollbar', `${gutter}px`);
    };

    syncScrollbarGutter();
    const observer = new ResizeObserver(syncScrollbarGutter);
    observer.observe(card);

    return () => observer.disconnect();
  }, [open, rows.length]);

  const isValid = useMemo(() => {
    if (isIncrease) {
      return areBudgetIncreaseRowsValid(rows, budgetDelta);
    }
    return areBudgetDecreaseRowsValid(rows, nextBudgetDisplay);
  }, [budgetDelta, isIncrease, nextBudgetDisplay, rows]);

  const isFullyAllocated = isIncrease && isBudgetIncreaseFullyAllocated(rows, budgetDelta);
  const isDecreaseFullyAllocated = !isIncrease && isBudgetDecreaseFullyAllocated(rows, nextBudgetDisplay);
  const isDecreaseOverAllocated =
    !isIncrease && Number(allocated.toFixed(2)) > Number(Number(nextBudgetDisplay || 0).toFixed(2));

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
        meta: { label: isIncrease ? 'Increase by' : 'Reduce by', align: 'center' },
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
        size: 180,
        minSize: 180,
        maxSize: 180,
        cell: ({ getValue }) => (
          <Typography variant="body-medium" truncate length={32}>
            {getValue()}
          </Typography>
        ),
      }),
      columnHelper.accessor(row => getAdItemCurrentBudgetDisplay(row), {
        id: 'allocatedBudget',
        header: 'Allocated Budget',
        meta: { label: 'Allocated Budget', align: 'start' },
        size: 140,
        minSize: 140,
        maxSize: 140,
        enableSorting: false,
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
  }, [currency, handleAllocationChange]);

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
          <Badge
            status="brand"
            emphasis="subtle"
            size="medium"
            showLeadingIcon
            className={styles.badge_container}
            icon={<CircleCheck size={12} />}
          >
            Available to allocate to ad items (Optional)
          </Badge>
        ) : (
          <Badge
            status="brand"
            emphasis="subtle"
            size="medium"
            showLeadingIcon
            className={styles.badge_container}
            icon={<CircleCheck size={12} />}
          >
            Reduce each ad item&apos;s budget to match the new total budget. (Required)
          </Badge>
        )}

        <div className={`${styles.table_wrap} ${styles.budget_ad_items_table}`}>
          <div className={styles.budget_ad_items_card} ref={budgetAdItemsCardRef}>
            <Table
              columns={columns}
              data={rows}
              getRowId={row => row.id}
              hidePagination
              stickyHeader
              maxHeight={300}
              embedded
              fallback={{
                title: 'No ad items found',
                description: 'Add ad items to this campaign to distribute budget.',
              }}
            />

            {rows.length > 0 && (
              <div
                className={styles.budget_items_footer_row}
                style={{ gridTemplateColumns: BUDGET_AD_ITEM_COLUMN_TEMPLATE }}
              >
                <div className={styles.budget_items_footer_cell}>
                  <Typography variant="body-strong">Total</Typography>
                </div>
                <div className={styles.budget_items_footer_cell}>
                  <Typography variant="body-medium">{formatCurrencyDisplay(totalAllocatedBudget, currency)}</Typography>
                </div>
                <div className={styles.budget_items_footer_cell}>
                  <Typography variant="body-medium">{formatCurrencyDisplay(totalSpend, currency)}</Typography>
                </div>
                <div className={styles.budget_items_footer_cell}>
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
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={styles.allocation_footer}>
          {isIncrease ? (
            <Badge
              status={isFullyAllocated ? 'positive' : allocated > budgetDelta ? 'negative' : 'brand'}
              emphasis="subtle"
              size="medium"
              showLeadingIcon
              className={styles.badge_container}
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
            <Badge
              status={isDecreaseFullyAllocated ? 'positive' : isDecreaseOverAllocated ? 'negative' : 'brand'}
              emphasis="subtle"
              size="medium"
              showLeadingIcon
              className={styles.badge_container}
              icon={
                isDecreaseFullyAllocated ? (
                  <CircleCheck size={12} />
                ) : isDecreaseOverAllocated ? (
                  <TriangleAlert size={12} />
                ) : (
                  <Clock size={12} />
                )
              }
            >
              {isDecreaseFullyAllocated
                ? 'Fully allocated and each ad item stays at or above what it\u2019s already spent.'
                : isDecreaseOverAllocated
                  ? `Allocated ${formatCurrencyDisplay(
                      allocated,
                      currency,
                    )} exceeds the new total budget of ${formatCurrencyDisplay(nextBudgetDisplay, currency)}.`
                  : `Allocated ${formatCurrencyDisplay(allocated, currency)} of ${formatCurrencyDisplay(
                      nextBudgetDisplay,
                      currency,
                    )} across ad items.`}
            </Badge>
          )}
        </div>
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default ConfirmBudgetUpdateModal;
