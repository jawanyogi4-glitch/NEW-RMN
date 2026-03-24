import { AdItem, Maybe } from 'types';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';

export const MATCHING_DATE_TOOL_TIP = {
  OFF: 'Toggle this switch to automatically sync creative dates with the parent ad item.',
  ON: 'Creative dates will be automatically synced with the parent ad item.',
};

export const useCreativeDatePickerProps = (adItem?: Maybe<AdItem>) => {
  const { timeZone } = useAccount();
  return {
    startDatePicker: {
      minDateTime: DateTimeParser.tz(adItem?.startDate, timeZone),
      maxDateTime: DateTimeParser.tz(adItem?.endDate, timeZone),
    },
    endDatePicker: {
      minDateTime: DateTimeParser.tz(adItem?.startDate, timeZone),
      maxDateTime: DateTimeParser.tz(adItem?.endDate, timeZone),
    },
  };
};
