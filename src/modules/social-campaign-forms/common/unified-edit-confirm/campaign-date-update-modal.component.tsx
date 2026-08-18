import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Checkbox, Typography, carterColors } from 'carter-dsl';
import CarterDateTimeRangePicker from '@/components/carter-date-time-range-picker/carter-date-time-range-picker.component';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { CalendarIcon } from '@/lib/icons';
import UnifiedEditConfirmDialog from './unified-edit-confirm-dialog.component';
import CampaignDateChangesTable from './campaign-date-changes-table.component';
import {
  areDateRowsReadyToConfirm,
  buildDateBulkUpdatesWithTz,
  buildDateModalRows,
  formatConfirmDateField,
  formatConfirmDateRange,
  getConfirmDatePickerDisabledState,
  getMinEndDateTime,
  getMinStartDateTime,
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
  const suppressConfirmUntilRef = useRef(0);

  const applyAll = useMemo(() => rows.length > 0 && rows.every(row => row.selected), [rows]);

  const handleApplyAll = useCallback((checked: boolean) => {
    setRows(prev => prev.map(row => ({ ...row, selected: checked })));
  }, []);

  const handleToggleRow = useCallback((id: string, checked: boolean) => {
    setRows(prev => prev.map(row => (row.id === id ? { ...row, selected: checked } : row)));
  }, []);

  const handleCustomDates = useCallback(
    (id: string, customStart?: DateTimeType | string | null, customEnd?: DateTimeType | string | null) => {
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
    },
    [startDate, endDate],
  );

  const markPickerInteraction = useCallback(() => {
    suppressConfirmUntilRef.current = Date.now() + 400;
  }, []);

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

  const dateErrorMessage = dateValidation.startDateError || dateValidation.endDateError;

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
      <Typography variant="body-medium" color={carterColors['text-secondary']}>
        Start and End Date<span className={styles.required}>*</span>
      </Typography>

      <div className={styles.date_fields}>
        <CarterDateTimeRangePicker
          className={styles.campaign_date_picker}
          value={{ startDate, endDate }}
          timeZone={timeZone}
          disabled={datePickerDisabled}
          startMinimumDate={isStartLocked ? undefined : minStartDateTime}
          endMinimumDate={minEndDateTime}
          onInteraction={markPickerInteraction}
          onChange={({ startDate: nextStart, endDate: nextEnd }) => {
            if (nextStart && !isStartLocked) setStartDate(DateTimeParser(nextStart));
            if (nextEnd && datePickerDisabled !== true) setEndDate(DateTimeParser(nextEnd));
          }}
        />
        <div className={styles.previous_row}>
          <Typography variant="body-default" color={carterColors['text-secondary']}>
            Previously {formatConfirmDateField(previousStartDate, timeZone)}
          </Typography>
          <Typography variant="body-default" color={carterColors['text-secondary']}>
            Previously {formatConfirmDateField(previousEndDate, timeZone)}
          </Typography>
        </div>
        {dateErrorMessage && (
          <div className={styles.date_field_error}>
            <Typography variant="body-default" color={carterColors['red-700']}>
              {dateErrorMessage}
            </Typography>
          </div>
        )}
      </div>

      <div className={styles.apply_all_row}>
        <Checkbox
          checked={applyAll}
          onCheckedChange={checked => handleApplyAll(Boolean(checked))}
          label="Apply new dates to all ad items below"
        />
      </div>

      <div className={styles.section_label}>
        <Typography variant="heading-medium" color={carterColors['text-secondary']}>
          Select Unified ad items to apply changes
        </Typography>
      </div>

      <div className={styles.table_wrap}>
        <CampaignDateChangesTable
          rows={rows}
          applyAll={applyAll}
          startDate={startDate}
          endDate={endDate}
          timeZone={timeZone}
          onApplyAll={handleApplyAll}
          onRowToggle={handleToggleRow}
          onCustomDates={handleCustomDates}
          onPickerInteraction={markPickerInteraction}
        />
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default CampaignDateUpdateModal;
