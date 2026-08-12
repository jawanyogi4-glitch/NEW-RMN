import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CarterCheckbox, Typography, carterColors } from 'shyftlabs-dsl';
import { Badge } from 'carter-dsl';
import { ChevronsUpDown, TriangleAlert } from 'lucide-react';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { CalendarIcon } from '@/lib/icons';
import UnifiedEditConfirmDialog from './unified-edit-confirm-dialog.component';
import {
  areDateRowsReadyToConfirm,
  buildDateBulkUpdatesWithTz,
  buildDateModalRows,
  formatConfirmDateField,
  formatConfirmDateRange,
  formatConfirmDateChip,
  getAdItemBadgeStatus,
  getAdItemStatusLabel,
  getConfirmDatePickerDisabledState,
  getMinEndDateTime,
  getMinStartDateTime,
  hasValidCustomDatesInRange,
  isAdItemWithinCampaignRange,
  validateConfirmCampaignDates,
} from './unified-edit-confirm.helper';
import {
  CampaignDateAdItemRow,
  CampaignDateModalConfirmPayload,
  UnifiedEditConfirmAdItem,
} from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

type CampaignDateUpdateModalProps = {
  open: boolean;
  adItems: UnifiedEditConfirmAdItem[];
  previousStartDate?: string | null;
  previousEndDate?: string | null;
  initialStartDate?: DateTimeType | null;
  initialEndDate?: DateTimeType | null;
  campaignStatus?: string | null;
  onCancel: () => void;
  onConfirm: (payload: CampaignDateModalConfirmPayload) => void;
  isConfirming?: boolean;
};

const DATE_CHIP_FORMAT = 'MMM D, YYYY';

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

const CampaignDateUpdateModal: React.FC<CampaignDateUpdateModalProps> = ({
  open,
  adItems,
  previousStartDate,
  previousEndDate,
  initialStartDate,
  initialEndDate,
  campaignStatus,
  onCancel,
  onConfirm,
  isConfirming,
}) => {
  const { timeZone } = useAccount();
  const [startDate, setStartDate] = useState<DateTimeType | null>(initialStartDate ?? null);
  const [endDate, setEndDate] = useState<DateTimeType | null>(initialEndDate ?? null);
  const [rows, setRows] = useState<CampaignDateAdItemRow[]>([]);
  const [applyAll, setApplyAll] = useState(false);
  const suppressConfirmUntilRef = useRef(0);

  const markPickerInteraction = () => {
    suppressConfirmUntilRef.current = Date.now() + 400;
  };

  const isConfirmSuppressed = () => Date.now() < suppressConfirmUntilRef.current;

  useEffect(() => {
    if (!open) return;
    setStartDate(initialStartDate ?? null);
    setEndDate(initialEndDate ?? null);
    if (initialStartDate && initialEndDate) {
      setRows(buildDateModalRows(adItems, initialStartDate, initialEndDate));
    } else {
      setRows([]);
    }
    setApplyAll(false);
  }, [open, adItems, initialStartDate, initialEndDate]);

  useEffect(() => {
    if (!open || !startDate || !endDate) return;
    setRows(prev => {
      const rebuilt = buildDateModalRows(adItems, startDate, endDate);
      return rebuilt.map(row => {
        const prior = prev.find(p => p.id === row.id);
        if (!prior) return row;
        const customStillValid =
          prior.customStartDate &&
          prior.customEndDate &&
          isAdItemWithinCampaignRange(
            prior.customStartDate.toISOString(),
            prior.customEndDate.toISOString(),
            startDate,
            endDate,
          );
        return {
          ...row,
          selected: prior.selected,
          customStartDate: customStillValid ? prior.customStartDate : null,
          customEndDate: customStillValid ? prior.customEndDate : null,
        };
      });
    });
  }, [startDate, endDate, adItems, open]);

  const dateValidation = useMemo(() => validateConfirmCampaignDates(startDate, endDate), [startDate, endDate]);

  const minEndDateTime = useMemo(() => getMinEndDateTime(startDate, timeZone), [startDate, timeZone]);
  const minStartDateTime = useMemo(() => getMinStartDateTime(timeZone), [timeZone]);

  const datePickerDisabled = useMemo(
    () => getConfirmDatePickerDisabledState(previousStartDate, previousEndDate, campaignStatus),
    [previousStartDate, previousEndDate, campaignStatus],
  );
  const isStartLocked = datePickerDisabled === 'start' || datePickerDisabled === true;

  const canConfirm = useMemo(() => {
    if (!dateValidation.isValid) return false;
    return areDateRowsReadyToConfirm(rows, startDate, endDate);
  }, [rows, startDate, endDate, dateValidation.isValid]);

  const hasOutOfRangeIssue = rows.some(
    row => row.selected && row.isOutOfRange && !hasValidCustomDatesInRange(row, startDate, endDate),
  );

  const dateErrorMessage = dateValidation.startDateError || dateValidation.endDateError;

  const handleApplyAll = (checked: boolean) => {
    setApplyAll(checked);
    setRows(prev => prev.map(row => ({ ...row, selected: checked })));
  };

  const handleToggleRow = (id: string, checked: boolean) => {
    setRows(prev => {
      const next = prev.map(row => (row.id === id ? { ...row, selected: checked } : row));
      setApplyAll(next.length > 0 && next.every(row => row.selected));
      return next;
    });
  };

  const handleCustomDates = (
    id: string,
    customStart?: DateTimeType | string | null,
    customEnd?: DateTimeType | string | null,
  ) => {
    if (!startDate || !endDate) return;
    const nextStart = customStart ? DateTimeParser(customStart) : null;
    const nextEnd = customEnd ? DateTimeParser(customEnd) : null;

    setRows(prev =>
      prev.map(row => {
        if (row.id !== id) return row;
        return {
          ...row,
          selected: true,
          ...(customStart !== undefined && { customStartDate: nextStart }),
          ...(customEnd !== undefined && { customEndDate: nextEnd }),
        };
      }),
    );
  };

  const handleConfirm = () => {
    if (isConfirmSuppressed()) return;
    if (!startDate || !endDate || !canConfirm) return;
    onConfirm({
      startDate,
      endDate,
      adItemUpdates: buildDateBulkUpdatesWithTz(rows, startDate, endDate, timeZone),
    });
  };

  const rangeLabel =
    startDate && endDate ? formatConfirmDateRange(startDate, endDate, timeZone, true) : 'the selected dates';

  return (
    <UnifiedEditConfirmDialog
      open={open}
      icon={<CalendarIcon size={20} />}
      title="Are you sure you want to update the campaign dates?"
      description={`The campaign will now run from ${rangeLabel}.`}
      onCancel={onCancel}
      onConfirm={handleConfirm}
      confirmDisabled={!canConfirm}
      isConfirming={isConfirming}
      width="lg"
    >
      <Typography variant="body-semibold" color={carterColors['text-900']}>
        Start and End Date<span className={styles.required}>*</span>
      </Typography>

      <div className={styles.date_fields}>
        <DateRangePicker
          className={styles.campaign_date_picker}
          value={{ startDate: startDate ?? undefined, endDate: endDate ?? undefined }}
          onChange={({ startDate: nextStart, endDate: nextEnd }) => {
            markPickerInteraction();
            if (nextStart && !isStartLocked) setStartDate(DateTimeParser(nextStart));
            if (nextEnd && datePickerDisabled !== true) setEndDate(DateTimeParser(nextEnd));
          }}
          withTimezone
          disabled={datePickerDisabled}
          calendarProps={{
            startDatePicker: {
              minDateTime: isStartLocked ? undefined : minStartDateTime,
            },
            endDatePicker: {
              minDateTime: minEndDateTime,
            },
          }}
        />
        <div className={styles.previous_row}>
          <Typography variant="caption-regular" color={carterColors['text-400']}>
            Previously {formatConfirmDateField(previousStartDate, timeZone)}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-400']}>
            Previously {formatConfirmDateField(previousEndDate, timeZone)}
          </Typography>
        </div>
        {dateErrorMessage && (
          <div className={styles.date_field_error}>
            <Typography variant="caption-regular" color={carterColors['red-700']}>
              {dateErrorMessage}
            </Typography>
          </div>
        )}
      </div>

      <div className={styles.apply_all_row}>
        <CarterCheckbox
          checked={applyAll}
          onChange={({ target }) => handleApplyAll(Boolean(target.checked))}
          label="Apply new dates to all ad items below"
        />
      </div>

      <div className={styles.section_label}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Select Unified ad items to apply changes
        </Typography>
      </div>

      <div className={styles.table_wrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.checkbox_col}>
                <CarterCheckbox checked={applyAll} onChange={({ target }) => handleApplyAll(Boolean(target.checked))} />
              </th>
              <th>
                <span className={styles.th_label}>
                  Unified Ad Item
                  <ChevronsUpDown size={12} />
                </span>
              </th>
              <th>
                <span className={styles.th_label}>
                  Status
                  <ChevronsUpDown size={12} />
                </span>
              </th>
              <th>
                <span className={styles.th_label}>
                  Current dates
                  <ChevronsUpDown size={12} />
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const needsDateSelection =
                row.isOutOfRange && !hasValidCustomDatesInRange(row, startDate, endDate);
              const showRowDatePicker =
                Boolean(startDate && endDate) && (needsDateSelection || row.selected);
              const statusLabel = needsDateSelection
                ? 'Select Date'
                : getAdItemStatusLabel(row.status, row.effectiveStatus);

              return (
                <tr key={row.id} className={needsDateSelection ? styles.out_of_range : undefined}>
                  <td className={styles.checkbox_col}>
                    <CarterCheckbox
                      checked={row.selected}
                      onChange={({ target }) => handleToggleRow(row.id, Boolean(target.checked))}
                    />
                  </td>
                  <td>
                    <Typography variant="body-regular" color={carterColors['text-900']}>
                      {row.name}
                    </Typography>
                  </td>
                  <td>
                    <Badge
                      status={needsDateSelection ? 'negative' : getAdItemBadgeStatus(row.status, row.effectiveStatus)}
                      emphasis={needsDateSelection ? 'bold' : 'subtle'}
                      size="small"
                      showLeadingIcon={needsDateSelection}
                      icon={needsDateSelection ? <TriangleAlert size={12} /> : undefined}
                    >
                      {statusLabel}
                    </Badge>
                  </td>
                  <td>
                    {showRowDatePicker && startDate && endDate ? (
                      <DateRangePicker
                        className={styles.row_date_picker}
                        format={DATE_CHIP_FORMAT}
                        calendarProps={{
                          startDatePicker: {
                            minDateTime: startDate,
                            maxDateTime: endDate,
                          },
                          endDatePicker: {
                            minDateTime: getMinEndDateTime(
                              row.customStartDate ??
                                (row.startDate ? DateTimeParser.utc(row.startDate).tz(timeZone) : startDate),
                              timeZone,
                            ),
                            maxDateTime: endDate,
                          },
                        }}
                        value={{
                          startDate:
                            row.customStartDate ??
                            (row.startDate ? DateTimeParser.utc(row.startDate).tz(timeZone) : startDate),
                          endDate:
                            row.customEndDate ??
                            (row.endDate ? DateTimeParser.utc(row.endDate).tz(timeZone) : endDate),
                        }}
                        onChange={({ startDate: customStart, endDate: customEnd }) => {
                          markPickerInteraction();
                          handleCustomDates(row.id, customStart, customEnd);
                        }}
                        withTimezone
                      />
                    ) : (
                      <DateRangeChips
                        start={row.customStartDate ?? row.startDate}
                        end={row.customEndDate ?? row.endDate}
                        timeZone={timeZone}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {hasOutOfRangeIssue && (
        <div className={`${styles.footer_banner} ${styles.danger}`}>
          <TriangleAlert size={16} />
          <span>Falls outside the new campaign range — set custom dates within range</span>
        </div>
      )}
    </UnifiedEditConfirmDialog>
  );
};

export default CampaignDateUpdateModal;
