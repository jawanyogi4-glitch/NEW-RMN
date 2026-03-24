import { useState } from 'react';
import { CarterDateRangePicker } from 'shyftlabs-dsl';
import { DateOrTimeView } from '@mui/x-date-pickers';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { datePickerView, DATE_FORMAT } from '@/common/constants';
import { WalletDatePickerCustomStyle } from '../../modules/wallet/common/wallet.common';

type DateRangeFilterProps = {
  onDateChange: (value: { startDate: DateTimeType | null; endDate: DateTimeType | null }) => void;
  withoutUTCConversion?: boolean;
};

const DateRangeFilter = ({ onDateChange, withoutUTCConversion = false }: DateRangeFilterProps) => {
  const { timeZone, account } = useAccount();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: DateTimeType | null;
    endDate: DateTimeType | null;
  }>({
    startDate: null,
    endDate: null,
  });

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
          sx: WalletDatePickerCustomStyle,
          label: 'Start Date',
          minDateTime,
          maxDateTime: selectedDate.endDate ?? undefined,
        },
        endDatePicker: {
          views: datePickerView.default as DateOrTimeView[],
          format: DATE_FORMAT.MM_DD_YYYY,
          sx: WalletDatePickerCustomStyle,
          label: 'End Date',
          disablePast: false,
          minDateTime: selectedDate.startDate ?? undefined,
        },
      }}
      onChange={({ startDate, endDate }) => {
        const newDate = {
          startDate: startDate
            ? withoutUTCConversion
              ? startDate.tz(timeZone).startOf('day')
              : startDate.tz(timeZone).startOf('day').utc()
            : null,

          endDate: endDate
            ? withoutUTCConversion
              ? endDate.tz(timeZone).endOf('day')
              : endDate.tz(timeZone).endOf('day').utc()
            : null,
        };
        setSelectedDate(newDate);
        onDateChange(newDate);
      }}
    />
  );
};

export default DateRangeFilter;
