import { useEffect, useRef, useState } from 'react';
import { CarterDateRangePicker } from 'shyftlabs-dsl';
import { DateOrTimeView } from '@mui/x-date-pickers';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { datePickerView, DATE_FORMAT } from '@/common/constants';
import styles from './DateRangeFilter.module.scss';

type DateRangeFilterProps = {
  onDateChange: (value: { startDate: DateTimeType | null; endDate: DateTimeType | null }) => void;
  withoutUTCConversion?: boolean;
  initialValue?: { startDate?: string; endDate?: string } | null;
};

export const DATE_PICKER_CUSTOM_STYLE = {
  '& .MuiInputBase-root': {
    height: '40px',
  },
};

const toFilteredStart = (m: DateTimeType, timeZone: string, withoutUTCConversion: boolean) => {
  const d = m.tz(timeZone).startOf('day');
  return withoutUTCConversion ? d : d.utc();
};

const toFilteredEnd = (m: DateTimeType, timeZone: string, withoutUTCConversion: boolean) => {
  const d = m.tz(timeZone).endOf('day');
  return withoutUTCConversion ? d : d.utc();
};

const NAIVE_DATE_FORMATS = [DATE_FORMAT.DEFAULT, `${DATE_FORMAT.DEFAULT}.SSS`, DATE_FORMAT.YYYYMMDD] as const;

/** `initialValue` strings have no zone; interpret either as account-local wall time or as UTC calendar fields. */
const parseNaiveInitialString = (raw: string, timeZone: string, withoutUTCConversion: boolean): DateTimeType => {
  const s = raw.trim();
  if (withoutUTCConversion) {
    const m = DateTimeParser.tz(s, timeZone);
    return m.isValid() ? m : DateTimeParser(s);
  }
  const utc = DateTimeParser.utc(s, [...NAIVE_DATE_FORMATS]);
  if (!utc.isValid()) {
    return DateTimeParser(s);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const ymd = utc.format('YYYY-MM-DD');
    return DateTimeParser.tz(ymd, 'YYYY-MM-DD', timeZone);
  }
  return utc;
};

function getInitialSyncKey(initialValue: DateRangeFilterProps['initialValue']): string {
  if (initialValue === undefined) {
    return 'omit';
  }
  if (initialValue === null) {
    return 'clear';
  }
  return `${initialValue.startDate ?? ''}\0${initialValue.endDate ?? ''}`;
}

const DateRangeFilter = ({ onDateChange, withoutUTCConversion = false, initialValue }: DateRangeFilterProps) => {
  const { timeZone, account } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: DateTimeType | null;
    endDate: DateTimeType | null;
  }>({
    startDate: null,
    endDate: null,
  });

  const initialSyncKey = getInitialSyncKey(initialValue);

  useEffect(() => {
    if (initialValue === undefined) {
      return;
    }
    if (initialValue === null || (!initialValue.startDate && !initialValue.endDate)) {
      setSelectedDate({ startDate: null, endDate: null });
      return;
    }
    const { startDate: startStr, endDate: endStr } = initialValue;
    const newStart = startStr
      ? toFilteredStart(
          parseNaiveInitialString(startStr, timeZone, withoutUTCConversion),
          timeZone,
          withoutUTCConversion,
        )
      : null;
    const newEnd = endStr
      ? toFilteredEnd(parseNaiveInitialString(endStr, timeZone, withoutUTCConversion), timeZone, withoutUTCConversion)
      : null;
    setSelectedDate({ startDate: newStart, endDate: newEnd });
  }, [initialSyncKey, timeZone, withoutUTCConversion]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const minDateTime = account?.createdAt ? DateTimeParser(account.createdAt) : undefined;

  const label =
    selectedDate.startDate && selectedDate.endDate
      ? `${selectedDate.startDate.format('MMM D')} - ${selectedDate.endDate.format('MMM D, YYYY')}`
      : 'Date Range';

  return (
    <div ref={containerRef} className={styles.wrapper}>
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`${styles.trigger_button} ${
          isOpen || (selectedDate.startDate && selectedDate.endDate) ? styles.active : ''
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={styles.calendar_icon}
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <span className={styles.label}>{label}</span>
        <svg
          width="10"
          height="6"
          viewBox="0 0 12 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={styles.chevron_icon}
        >
          <path d="M1 1.5L6 6.5L11 1.5" />
        </svg>
      </button>

      {isOpen && (
        <div className={styles.popover}>
          <CarterDateRangePicker
            value={{ startDate: selectedDate.startDate, endDate: selectedDate.endDate }}
            withTimezone
            timeZone={timeZone}
            calendarProps={{
              startDatePicker: {
                views: datePickerView.default as DateOrTimeView[],
                format: DATE_FORMAT.MM_DD_YYYY,
                sx: DATE_PICKER_CUSTOM_STYLE,
                label: 'Start Date',
                minDateTime,
                maxDateTime: selectedDate.endDate ?? undefined,
              },
              endDatePicker: {
                views: datePickerView.default as DateOrTimeView[],
                format: DATE_FORMAT.MM_DD_YYYY,
                sx: DATE_PICKER_CUSTOM_STYLE,
                label: 'End Date',
                disablePast: false,
                minDateTime: selectedDate.startDate ?? undefined,
              },
            }}
            onChange={({ startDate, endDate }) => {
              let nextStart: DateTimeType | null = null;
              let nextEnd: DateTimeType | null = null;
              if (startDate) {
                nextStart = toFilteredStart(startDate, timeZone, withoutUTCConversion);
              }
              if (endDate) {
                nextEnd = toFilteredEnd(endDate, timeZone, withoutUTCConversion);
              }
              const newDate = { startDate: nextStart, endDate: nextEnd };
              setSelectedDate(newDate);
              onDateChange(newDate);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default DateRangeFilter;
