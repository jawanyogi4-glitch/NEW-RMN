import React from 'react';
import { Badge, Checkbox } from 'carter-dsl';
import { TriangleAlert } from 'lucide-react';
import CarterDateTimeRangePicker from '@/components/carter-date-time-range-picker/carter-date-time-range-picker.component';
import { LabelToolTip } from '@/components/tooltip';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import {
  adItemNeedsDateSelection,
  CAMPAIGN_DATE_OUT_OF_RANGE_MESSAGE,
  formatConfirmDateChip,
  getAdItemBadgeStatus,
  getAdItemStatusLabel,
  getMinEndDateTime,
} from './unified-edit-confirm.helper';
import { CampaignDateAdItemRow } from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

const DATE_CHIP_FORMAT = 'MMM D, YYYY';

const toLocalUtcDate = (value: string, timeZone?: string): DateTimeType =>
  timeZone ? DateTimeParser.utc(value).tz(timeZone) : DateTimeParser.utc(value);

const DateRangeChips: React.FC<{
  start?: string | DateTimeType | null;
  end?: string | DateTimeType | null;
  timeZone?: string;
}> = ({ start, end, timeZone }) => (
  <div className={styles.date_range_row}>
    <span className={styles.date_chip}>{formatConfirmDateChip(start, timeZone)}</span>
    <span className={styles.date_chip_arrow} aria-hidden>
      →
    </span>
    <span className={styles.date_chip}>{formatConfirmDateChip(end, timeZone)}</span>
  </div>
);

export type CampaignDateChangesTableProps = {
  rows: CampaignDateAdItemRow[];
  applyAll: boolean;
  startDate: DateTimeType | null;
  endDate: DateTimeType | null;
  timeZone?: string;
  onApplyAll: (checked: boolean) => void;
  onRowToggle: (id: string, checked: boolean) => void;
  onCustomDates: (
    id: string,
    customStart?: DateTimeType | string | null,
    customEnd?: DateTimeType | string | null,
  ) => void;
  onPickerInteraction: () => void;
};

const CampaignDateChangesTable: React.FC<CampaignDateChangesTableProps> = ({
  rows,
  applyAll,
  startDate,
  endDate,
  timeZone,
  onApplyAll,
  onRowToggle,
  onCustomDates,
  onPickerInteraction,
}) => {
  const renderDatesCell = (rowData: CampaignDateAdItemRow) => {
    const needsDateSelection = adItemNeedsDateSelection(rowData, startDate, endDate);
    const showRowDatePicker = Boolean(startDate && endDate) && (needsDateSelection || rowData.selected);

    if (showRowDatePicker && startDate && endDate) {
      const rowStartDate =
        rowData.customStartDate ?? (rowData.startDate ? toLocalUtcDate(rowData.startDate, timeZone) : startDate);
      const rowEndDate =
        rowData.customEndDate ?? (rowData.endDate ? toLocalUtcDate(rowData.endDate, timeZone) : endDate);

      return (
        <CarterDateTimeRangePicker
          className={styles.row_date_picker}
          compact
          timeZone={timeZone ?? ''}
          value={{
            startDate: rowStartDate,
            endDate: rowEndDate,
          }}
          startMinimumDate={startDate}
          startMaximumDate={endDate}
          endMinimumDate={getMinEndDateTime(rowStartDate, timeZone)}
          endMaximumDate={endDate}
          dateFormat={DATE_CHIP_FORMAT}
          onInteraction={onPickerInteraction}
          onChange={({ startDate: customStart, endDate: customEnd }) => {
            onCustomDates(rowData.id, customStart, customEnd);
          }}
        />
      );
    }

    return (
      <DateRangeChips
        start={rowData.customStartDate ?? rowData.startDate}
        end={rowData.customEndDate ?? rowData.endDate}
        timeZone={timeZone}
      />
    );
  };

  const renderStatusCell = (rowData: CampaignDateAdItemRow) => {
    const needsDateSelection = adItemNeedsDateSelection(rowData, startDate, endDate);
    const statusLabel = needsDateSelection
      ? 'Select Date'
      : getAdItemStatusLabel(rowData.status, rowData.effectiveStatus);

    return (
      <Badge
        className={styles.badge_container}
        status={needsDateSelection ? 'negative' : getAdItemBadgeStatus(rowData.status, rowData.effectiveStatus)}
        emphasis={needsDateSelection ? 'bold' : 'subtle'}
        size="medium"
        showLeadingIcon={needsDateSelection}
        icon={needsDateSelection ? <TriangleAlert size={12} /> : undefined}
      >
        {statusLabel}
      </Badge>
    );
  };

  if (rows.length === 0) {
    return (
      <div className={styles.date_changes_empty}>
        <strong>No ad items found</strong>
        <span>Add ad items to this campaign to apply date changes.</span>
      </div>
    );
  }

  const hasOutOfRangeIssue = rows.some(row => adItemNeedsDateSelection(row, startDate, endDate));

  return (
    <div className={styles.date_changes_section}>
      <div className={styles.date_changes_table}>
        <div className={styles.date_changes_header}>
          <div className={styles.date_changes_header_cell_select}>
            <Checkbox checked={applyAll} onCheckedChange={checked => onApplyAll(Boolean(checked))} />
          </div>
          <div className={styles.date_changes_header_cell}>Unified Ad Item</div>
          <div className={styles.date_changes_header_cell}>Status</div>
          <div className={styles.date_changes_header_cell}>Current dates</div>
        </div>

        <div className={styles.date_changes_body}>
          {rows.map(row => {
            const needsDateSelection = adItemNeedsDateSelection(row, startDate, endDate);

            return (
              <div
                key={row.id}
                className={[styles.date_changes_row, needsDateSelection ? styles.date_changes_row_error : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className={styles.date_changes_cell_select}>
                  <Checkbox
                    checked={row.selected}
                    onCheckedChange={checked => onRowToggle(row.id, Boolean(checked))}
                  />
                </div>
                <div className={styles.date_changes_cell_name}>
                  <LabelToolTip label={row.name} trimLength={30} labelClassName={styles.ad_item_name_cell} />
                </div>
                <div className={styles.date_changes_cell_status}>{renderStatusCell(row)}</div>
                <div className={styles.date_changes_cell_dates}>{renderDatesCell(row)}</div>
              </div>
            );
          })}
        </div>
      </div>

      {hasOutOfRangeIssue && (
        <Badge
          className={styles.badge_container}
          status="negative"
          emphasis="subtle"
          size="medium"
          showLeadingIcon
          icon={<TriangleAlert size={16} aria-hidden />}
          role="alert"
        >
          {CAMPAIGN_DATE_OUT_OF_RANGE_MESSAGE}
        </Badge>
      )}
    </div>
  );
};

export default CampaignDateChangesTable;
