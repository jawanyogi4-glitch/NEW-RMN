import React, { useCallback, useMemo } from 'react';
import { DatePicker } from 'carter-dsl';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import {
  fromCarterPickerDate,
  toCarterMinimumDate,
  toCarterPickerDate,
} from './carter-date-time-range-picker.helper';
import styles from './carter-date-time-range-picker.module.scss';

export type CarterDateTimeRangeValue = {
  startDate?: DateTimeType | string | null;
  endDate?: DateTimeType | string | null;
};

type CarterDateTimeRangePickerProps = {
  className?: string;
  value: CarterDateTimeRangeValue;
  onChange: (value: CarterDateTimeRangeValue) => void;
  timeZone: string;
  disabled?: boolean | 'start' | 'end';
  startMinimumDate?: DateTimeType | null;
  startMaximumDate?: DateTimeType | null;
  endMinimumDate?: DateTimeType | null;
  endMaximumDate?: DateTimeType | null;
  isClearable?: boolean;
  compact?: boolean;
  onInteraction?: () => void;
  dateFormat?: string;
  /** Set false for date-only ranges where the time of day is derived rather than picked. */
  showHours?: boolean;
};

const CarterDateTimeRangePicker: React.FC<CarterDateTimeRangePickerProps> = ({
  className,
  value,
  onChange,
  timeZone,
  disabled = false,
  startMinimumDate,
  startMaximumDate,
  endMinimumDate,
  endMaximumDate,
  isClearable = false,
  compact = false,
  onInteraction,
  dateFormat = DATE_FORMAT.MMM_DD_YYYY_HH_MM,
  showHours = true,
}) => {
  const isStartDisabled = disabled === true || disabled === 'start';
  const isEndDisabled = disabled === true || disabled === 'end';

  const formatDate = useCallback(
    (date: Date) => DateTimeParser.tz(date, timeZone).format(dateFormat),
    [dateFormat, timeZone],
  );

  const startPickerValue = useMemo(
    () => toCarterPickerDate(value.startDate, timeZone),
    [value.startDate, timeZone],
  );
  const endPickerValue = useMemo(() => toCarterPickerDate(value.endDate, timeZone, true), [value.endDate, timeZone]);

  const handleStartChange = (date: Date | null) => {
    if (isStartDisabled) return;
    onInteraction?.();
    onChange({
      ...value,
      startDate: fromCarterPickerDate(date, timeZone),
    });
  };

  const handleEndChange = (date: Date | null) => {
    if (isEndDisabled) return;
    onInteraction?.();
    onChange({
      ...value,
      endDate: fromCarterPickerDate(date, timeZone),
    });
  };

  return (
    <div className={[styles.container, compact ? styles.compact : '', className].filter(Boolean).join(' ')}>
      <div className={[styles.picker, isStartDisabled ? styles.disabled : ''].filter(Boolean).join(' ')}>
        <DatePicker
          value={startPickerValue}
          timezone={timeZone}
          valueOutput="timezone"
          minimumDate={toCarterMinimumDate(startMinimumDate ?? undefined)}
          maximumDate={toCarterMinimumDate(startMaximumDate ?? undefined)}
          hourProps={{ showHours }}
          isClearable={isClearable}
          placeholder="Start date"
          formatDate={formatDate}
          onDateChange={handleStartChange}
        />
      </div>
      <div className={[styles.picker, isEndDisabled ? styles.disabled : ''].filter(Boolean).join(' ')}>
        <DatePicker
          value={endPickerValue}
          timezone={timeZone}
          valueOutput="timezone"
          minimumDate={toCarterMinimumDate(endMinimumDate ?? undefined)}
          maximumDate={toCarterMinimumDate(endMaximumDate ?? undefined)}
          hourProps={{ showHours, includeEndOfDay: showHours }}
          isClearable={isClearable}
          placeholder="End date"
          formatDate={formatDate}
          onDateChange={handleEndChange}
        />
      </div>
    </div>
  );
};

export default CarterDateTimeRangePicker;
