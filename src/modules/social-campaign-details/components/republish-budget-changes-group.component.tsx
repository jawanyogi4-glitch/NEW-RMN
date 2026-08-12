import React, { useCallback, useMemo } from 'react';
import { Badge, Table } from 'carter-dsl';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { UnifiedPendingChange } from 'types';
import confirmStyles from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.module.scss';
import { buildPendingBudgetChangesView, PendingBudgetAdItemRow } from '../helpers/republish-pending-changes.helper';
import {
  BudgetSummaryRow,
  getRepublishBudgetChangesColumns,
  getRepublishBudgetSummaryColumns,
} from '../helpers/republish-budget-changes-table.helper';

type RepublishBudgetChangesGroupBodyProps = {
  changes: UnifiedPendingChange[];
  isIncrease: boolean;
  selectedIds: Set<string>;
  onChangeToggle: (changeId: string, checked: boolean) => void;
};

const isBudgetRowSelected = (row: PendingBudgetAdItemRow, selectedIds: Set<string>): boolean =>
  selectedIds.has(row.changeId);

const RepublishBudgetChangesGroupBody: React.FC<RepublishBudgetChangesGroupBodyProps> = ({
  changes,
  isIncrease,
  selectedIds,
  onChangeToggle,
}) => {
  const view = useMemo(() => buildPendingBudgetChangesView(changes), [changes]);

  const allAdItemsSelected =
    view.adItems.length > 0 && view.adItems.every(row => isBudgetRowSelected(row, selectedIds));

  const handleApplyAll = useCallback(
    (checked: boolean) => {
      view.adItems.forEach(row => onChangeToggle(row.changeId, checked));
    },
    [onChangeToggle, view.adItems],
  );

  const handleRowToggle = useCallback(
    (row: PendingBudgetAdItemRow, checked: boolean) => {
      onChangeToggle(row.changeId, checked);
    },
    [onChangeToggle],
  );

  const budgetSummaryData = useMemo<BudgetSummaryRow[]>(
    () => [
      {
        id: 'budget-summary',
        previousDisplay: view.previousDisplay,
        nextBudgetDisplay: view.nextBudgetDisplay,
        budgetDelta: view.budgetDelta,
      },
    ],
    [view.budgetDelta, view.nextBudgetDisplay, view.previousDisplay],
  );

  const budgetSummaryColumns = useMemo(() => getRepublishBudgetSummaryColumns(isIncrease), [isIncrease]);

  const adItemColumns = useMemo(
    () =>
      getRepublishBudgetChangesColumns({
        allAdItemsSelected,
        isRowSelected: row => isBudgetRowSelected(row, selectedIds),
        onApplyAll: handleApplyAll,
        onRowToggle: handleRowToggle,
        isIncrease,
      }),
    [allAdItemsSelected, handleApplyAll, handleRowToggle, isIncrease, selectedIds],
  );

  return (
    <div className={confirmStyles.budget_modal_content}>
      <div className={confirmStyles.budget_summary}>
        <Table
          columns={budgetSummaryColumns}
          data={budgetSummaryData}
          getRowId={row => row.id}
          hidePagination
          embedded
        />
      </div>

      {isIncrease ? (
        <div className={confirmStyles.allocation_badge_row}>
          <Badge status="brand" emphasis="subtle" size="medium" showLeadingIcon icon={<CircleCheck size={12} />}>
            Available to allocate to Ad Item (Optional)
          </Badge>
        </div>
      ) : (
        <div className={`${confirmStyles.footer_banner} ${confirmStyles.warning}`}>
          <TriangleAlert size={16} />
          Reduce each ad item&apos;s budget to match the new total budget.
        </div>
      )}

      {view.adItems.length > 0 && (
        <Table
          columns={adItemColumns}
          data={view.adItems}
          getRowId={row => row.entityId}
          hidePagination
          stickyHeader
          maxHeight={300}
          aria-label="Unified ad item budget changes"
        />
      )}
    </div>
  );
};

export default RepublishBudgetChangesGroupBody;
