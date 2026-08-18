import React, { useCallback, useMemo } from 'react';
import { Checkbox, DatePicker, Table, Typography, carterColors } from 'carter-dsl';
import { UnifiedPendingChange } from 'types';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { DATE_FORMAT } from '@/common/constants';
import {
  toCarterPickerDate,
} from '@/components/carter-date-time-range-picker/carter-date-time-range-picker.helper';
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

  const hasStartChange = Boolean(view.campaignStart?.newValue);
  const hasEndChange = Boolean(view.campaignEnd?.newValue);
  const dateFieldLabel =
    hasStartChange && hasEndChange ? 'Start and End Date' : hasStartChange ? 'Start Date' : 'End Date';

  return (
    <div className={styles.date_group_body}>
      {(hasStartChange || hasEndChange) && (
        <>
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            {dateFieldLabel}
            <span className={confirmStyles.required}>*</span>
          </Typography>

          <div className={confirmStyles.date_fields}>
            <div className={`${confirmStyles.campaign_date_picker} ${styles.campaign_date_fields}`}>
              {hasStartChange && (
                <div className={styles.campaign_date_field}>
                  <DatePicker
                    value={toCarterPickerDate(view.campaignStart?.newValue, timeZone)}
                    timezone={timeZone}
                    valueOutput="timezone"
                    hourProps={{ showHours: true }}
                    formatDate={date => DateTimeParser.tz(date, timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)}
                    placeholder="Start date"
                  />
                  <Typography variant="label-small" color={carterColors['text-disabled']}>
                    Previously {formatConfirmDateField(view.campaignStart?.oldValue, timeZone)}
                  </Typography>
                </div>
              )}
              {hasEndChange && (
                <div className={styles.campaign_date_field}>
                  <DatePicker
                    value={toCarterPickerDate(view.campaignEnd?.newValue, timeZone, true)}
                    timezone={timeZone}
                    valueOutput="timezone"
                    hourProps={{ showHours: true, includeEndOfDay: true }}
                    formatDate={date => DateTimeParser.tz(date, timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)}
                    placeholder="End date"
                  />
                  <Typography variant="label-small" color={carterColors['text-disabled']}>
                    Previously {formatConfirmDateField(view.campaignEnd?.oldValue, timeZone)}
                  </Typography>
                </div>
              )}
            </div>
          </div>
        </>
      )}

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
