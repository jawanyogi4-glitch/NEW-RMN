import { useEffect, useState } from 'react';
import { CarterDateRangePicker } from 'shyftlabs-dsl';
import { DateOrTimeView } from '@mui/x-date-pickers';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { datePickerView, DATE_FORMAT } from '@/common/constants';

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

  const minDateTime = account?.createdAt ? DateTimeParser(account.createdAt) : undefined;

  return (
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
  );
};

export default DateRangeFilter;
