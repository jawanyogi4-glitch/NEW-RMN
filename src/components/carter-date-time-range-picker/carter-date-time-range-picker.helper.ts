import { isLastSecond } from '@/common/helpers';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';

const isEndOfDay = (date: DateTimeType, timeZone?: string): boolean => {
  if (!timeZone) return false;
  const localized = DateTimeParser.tz(date, timeZone);
  return localized.hours() === 23 && localized.minutes() === 59;
};

/** API end dates are stored 1s before the picker value; restore for display (except 23:59 EOD). */
export const normalizeEndDateForPicker = (
  endDate: DateTimeType,
  timeZone?: string,
): DateTimeType => {
  if (timeZone && isEndOfDay(endDate, timeZone)) return endDate;
  if (isLastSecond(endDate)) {
    return endDate.clone().add(1, 'second').startOf('minute');
  }
  return endDate;
};

export const toCarterPickerDate = (
  value?: string | DateTimeType | null,
  timeZone?: string,
  isEnd = false,
): Date | null => {
  if (!value) return null;

  const parsed = DateTimeParser.isMoment(value)
    ? (value as DateTimeType).clone()
    : timeZone
      ? DateTimeParser.utc(value).tz(timeZone)
      : DateTimeParser(value);

  if (!parsed?.isValid?.()) return null;

  const normalized = isEnd ? normalizeEndDateForPicker(parsed, timeZone) : parsed;
  return normalized.toDate();
};

export const fromCarterPickerDate = (date: Date | null, timeZone: string): DateTimeType | null =>
  date ? DateTimeParser.tz(date, timeZone) : null;

export const toCarterMinimumDate = (value?: DateTimeType | null): Date | undefined => value?.toDate();
