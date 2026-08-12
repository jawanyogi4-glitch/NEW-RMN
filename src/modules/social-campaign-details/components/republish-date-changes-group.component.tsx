import React, { useCallback, useMemo } from 'react';
import { Checkbox, DateRangePicker, Table, Typography, carterColors } from 'carter-dsl';
import { UnifiedPendingChange } from 'types';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { formatConfirmDateField } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';
import confirmStyles from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.module.scss';
import { buildPendingDateChangesView, PendingDateAdItemRow } from '../helpers/republish-pending-changes.helper';
import { getRepublishDateChangesColumns } from '../helpers/republish-date-changes-table.helper';
import styles from '../styles/republish-pending-changes.module.scss';

type RepublishDateChangesGroupBodyProps = {
  changes: UnifiedPendingChange[];
  selectedIds: Set<string>;
  onChangeToggle: (changeId: string, checked: boolean) => void;
};

const isAdItemRowSelected = (row: PendingDateAdItemRow, selectedIds: Set<string>): boolean =>
  row.changeIds.length > 0 && row.changeIds.every(id => selectedIds.has(id));

const RepublishDateChangesGroupBody: React.FC<RepublishDateChangesGroupBodyProps> = ({
  changes,
  selectedIds,
  onChangeToggle,
}) => {
  const { timeZone } = useAccount();
  const view = useMemo(() => buildPendingDateChangesView(changes), [changes]);

  const allAdItemsSelected =
    view.adItems.length > 0 && view.adItems.every(row => isAdItemRowSelected(row, selectedIds));

  const handleApplyAll = useCallback(
    (checked: boolean) => {
      view.adItems.forEach(row => {
        row.changeIds.forEach(id => onChangeToggle(id, checked));
      });
    },
    [onChangeToggle, view.adItems],
  );

  const handleAdItemToggle = useCallback(
    (row: PendingDateAdItemRow, checked: boolean) => {
      row.changeIds.forEach(id => onChangeToggle(id, checked));
    },
    [onChangeToggle],
  );

  const getAdItemDisplayDates = useCallback((row: PendingDateAdItemRow) => {
    const newStart = row.startChange?.newValue ?? row.startChange?.oldValue;
    const newEnd = row.endChange?.newValue ?? row.endChange?.oldValue;
    return { start: newStart, end: newEnd };
  }, []);

  const columns = useMemo(
    () =>
      getRepublishDateChangesColumns({
        allAdItemsSelected,
        isRowSelected: row => isAdItemRowSelected(row, selectedIds),
        onApplyAll: handleApplyAll,
        onRowToggle: handleAdItemToggle,
        timeZone,
        getAdItemDisplayDates,
      }),
    [allAdItemsSelected, getAdItemDisplayDates, handleAdItemToggle, handleApplyAll, selectedIds, timeZone],
  );

  const campaignStartValue = view.campaignStart?.newValue ? DateTimeParser(view.campaignStart.newValue) : undefined;
  const campaignEndValue = view.campaignEnd?.newValue ? DateTimeParser(view.campaignEnd.newValue) : undefined;

  return (
    <div className={styles.date_group_body}>
      <Typography variant="body-strong" color={carterColors['text-primary']}>
        Start and End Date<span className={confirmStyles.required}>*</span>
      </Typography>

      <div className={confirmStyles.date_fields}>
        <DateRangePicker
          className={styles.campaign_date_range}
          value={{
            start: campaignStartValue?.toDate() ?? null,
            end: campaignEndValue?.toDate() ?? null,
          }}
          timezone={timeZone}
          valueOutput="timezone"
          open={false}
          onOpenChange={() => undefined}
        />
        {(view.campaignStart || view.campaignEnd) && (
          <div className={confirmStyles.previous_row}>
            <Typography variant="label-small" color={carterColors['text-disabled']}>
              Previously {formatConfirmDateField(view.campaignStart?.oldValue, timeZone)}
            </Typography>
            <Typography variant="label-small" color={carterColors['text-disabled']}>
              Previously {formatConfirmDateField(view.campaignEnd?.oldValue, timeZone)}
            </Typography>
          </div>
        )}
      </div>

      {view.adItems.length > 0 && (
        <>
          <div className={confirmStyles.apply_all_row}>
            <Checkbox
              checked={allAdItemsSelected}
              onCheckedChange={checked => handleApplyAll(Boolean(checked))}
              label="Apply new dates to all ad items below"
            />
          </div>

          <div className={confirmStyles.section_label}>
            <Typography variant="body-strong" color={carterColors['text-primary']}>
              Selected unified ad items
            </Typography>
          </div>

          <Table
            columns={columns}
            data={view.adItems}
            getRowId={row => row.entityId}
            hidePagination
            stickyHeader
            maxHeight={300}
            aria-label="Selected unified ad items"
          />
        </>
      )}
    </div>
  );
};

export default RepublishDateChangesGroupBody;
