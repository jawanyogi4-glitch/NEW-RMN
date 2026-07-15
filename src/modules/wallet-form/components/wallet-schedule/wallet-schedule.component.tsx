import { CarterCheckbox } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { Wallet } from 'types';
import Field from '@/components/field/field.component';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import useAccount from '@/contexts/account/account-data.hook';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { WalletEnums } from '@/modules/wallet/common/wallet.common';
import { WalletFormInput } from '../../helper/wallet-form.helper';
import { useWalletFormDatesHelper } from '../../helper/wallet-form-dates.helper';
import styles from './wallet-schedule.module.scss';

type WalletScheduleProps = {
  wallet?: Wallet;
};

const WalletSchedule = ({ wallet }: WalletScheduleProps) => {
  const { timeZone } = useAccount();
  const { setValues, values } = useFormikContext<WalletFormInput>();

  const {
    minimumStartDate,
    minimumEndDate,
    isDateScheduleAllowed,
    isDateScheduleBlocked,
    defaultStartDate,
    defaultEndDate,
  } = useWalletFormDatesHelper({
    wallet,
    values,
  });

  if (!isDateScheduleAllowed) {
    return null;
  }

  if (isDateScheduleBlocked) {
    return (
      <div className={styles.container}>
        <div className={styles.divider} />
        <WarningBar label={WalletEnums.WALLET_SCHEDULE_BLOCKED} />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.divider} />
      <CarterCheckbox
        id="isScheduled"
        label="Set Schedule for This Wallet"
        checked={!!values.isScheduled}
        data-testid="addScheduleCheckBox"
        onChange={() => {
          setValues(prev => ({
            ...prev,
            isScheduled: !prev.isScheduled,
            startDate: !prev.isScheduled ? defaultStartDate : undefined,
            endDate: !prev.isScheduled ? defaultEndDate : undefined,
          }));
        }}
      />
      {values.isScheduled && (
        <div className={styles.row_wrapper}>
          <Field
            label="Start and End Date"
            fullWidth
            moreInfo={`The dates you select will be in ${timeZone} timezone. Make sure this timezone aligns with your intended schedule`}
          >
            <DateRangePicker
              value={{ startDate: values.startDate, endDate: values.endDate }}
              withTimezone
              calendarProps={{
                startDatePicker: {
                  minDateTime: minimumStartDate,
                },
                endDatePicker: {
                  minDateTime: minimumEndDate,
                },
              }}
              onChange={({ startDate, endDate }) => {
                setValues(prev => ({
                  ...prev,
                  startDate,
                  endDate,
                }));
              }}
            />
          </Field>
          <div className={styles.empty_div} />
        </div>
      )}
    </div>
  );
};

export default WalletSchedule;
