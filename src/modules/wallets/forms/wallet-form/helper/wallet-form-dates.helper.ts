import { useMemo } from 'react';
import { Wallet, WalletPaymentMethod } from 'types';
import useAccount from '@/contexts/account/account-data.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { WalletFormInput } from './wallet-form.helper';

const toNextHourInTimezone = (utcDate: string, timezone: string): DateTimeType =>
  DateTimeParser.tz(utcDate, timezone).startOf('hour').add(1, 'hour').set('seconds', 0).set('milliseconds', 0);

export const useWalletFormDatesHelper = ({ wallet, values }: { wallet?: Wallet; values: WalletFormInput }) => {
  const { account, timeZone } = useAccount();
  const { pickerMinDate } = useConfigs();

  const isDateScheduleAllowed = wallet?.paymentMethod === WalletPaymentMethod.Contract;

  const minimumStartDate = useMemo(() => {
    if (wallet?.firstContractRequestDate) {
      return DateTimeParser.tz(wallet.firstContractRequestDate, timeZone);
    }
    const minimumAccountDate = account?.createdAt
      ? DateTimeParser(account.createdAt)
      : pickerMinDate
      ? DateTimeParser(pickerMinDate)
      : undefined;

    return minimumAccountDate;
  }, [account, pickerMinDate, timeZone, wallet?.firstContractRequestDate]);

  const defaultStartDate = useMemo(() => {
    if (wallet?.firstContractRequestDate) {
      return toNextHourInTimezone(wallet.firstContractRequestDate, timeZone);
    }
    return DateTimeParser.tz(timeZone).add(1, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0);
  }, [timeZone, wallet?.firstContractRequestDate]);

  const defaultEndDate = useMemo(() => {
    if (wallet?.linkedAdItemsMaxEndDate) {
      return toNextHourInTimezone(wallet.linkedAdItemsMaxEndDate, timeZone);
    }
    return defaultStartDate.clone().endOf('day').set('milliseconds', 0);
  }, [timeZone, wallet?.linkedAdItemsMaxEndDate, defaultStartDate]);

  const minimumEndDate = useMemo(() => {
    const now = DateTimeParser.tz(timeZone);
    const parsedStartDate =
      typeof values.startDate === 'string'
        ? DateTimeParser.tz(values.startDate, timeZone)
        : values.startDate?.clone?.() || now;
    const minimumEndDateWithBuffer = parsedStartDate.clone().add(1, 'hour');

    if (wallet?.linkedAdItemsMaxEndDate) {
      const parsedLinkedAdItemsMaxEndDate = toNextHourInTimezone(wallet.linkedAdItemsMaxEndDate, timeZone);
      if (parsedLinkedAdItemsMaxEndDate.isAfter(minimumEndDateWithBuffer)) {
        return parsedLinkedAdItemsMaxEndDate;
      }
    }
    return minimumEndDateWithBuffer;
  }, [wallet?.linkedAdItemsMaxEndDate, values.startDate, timeZone]);

  const isDateScheduleBlocked = useMemo(() => {
    if (wallet?.linkedAdItemsMinStartDate && wallet?.firstContractRequestDate) {
      const parsedLinkedAdItemsMinStartDate = DateTimeParser.tz(wallet.linkedAdItemsMinStartDate, timeZone);
      const parsedFirstContractApprovalDate = DateTimeParser.tz(wallet.firstContractRequestDate, timeZone);
      return parsedLinkedAdItemsMinStartDate.isBefore(parsedFirstContractApprovalDate);
    }
    return false;
  }, [timeZone, wallet?.linkedAdItemsMinStartDate, wallet?.firstContractRequestDate]);

  return {
    isDateScheduleAllowed,
    isDateScheduleBlocked,
    minimumStartDate,
    minimumEndDate,
    defaultStartDate,
    defaultEndDate,
  };
};
