import { CarterCheckbox, CarterDateRangePicker, CarterInput, CarterRadioGroup, CarterSelect } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { ReportScheduleFreq, ReportScheduleTime } from 'types';
import DateTimeParser from '@/lib/date-time-parser';
import { isDateRangeAllowed } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccount from '@/contexts/account/account-data.hook';
import { getTimeFrequencies, REPORTING_FREQUENCIES } from '@/common/picker-options';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { BOOLEAN_ENUM, DATE_FORMAT } from '@/common/constants';
import Field from '@/components/field/field.component';
import styles from '../../styles/forms/report-details-form.module.scss';
import { TReportForm } from '../../helper/report';

interface IReportDetailsForm {
  isEditMode: boolean;
}

const ReportDetailsForm: React.FC<IReportDetailsForm> = props => {
  const { isEditMode } = props;
  const { pickerMinDate, reportMaxDuration } = useConfigs();
  const { timeZone, account } = useAccount();
  const { showAlert } = useAlert();

  const { touched, errors, values, setFieldValue, setValues } = useFormikContext<TReportForm>();

  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : DateTimeParser(pickerMinDate);

  return (
    <div className={styles.container}>
      <div className={styles.row}>
        <Field label="Name" required className={styles.field}>
          <CarterInput
            name="name"
            type="text"
            value={values.name}
            error={touched.name && !!errors.name}
            errorMessage={touched.name && errors.name ? errors.name : undefined}
            onChange={({ target }) => setFieldValue('name', target.value)}
            data-testid='reporting-name-input'
          />
        </Field>
        <div style={{ flex: 1 }}>
          {!values.schedule.allowCreateSchedule && (
            <Field label="Report Period" required className={styles.field}>
              <CarterDateRangePicker
                withTimezone
                timeZone={timeZone}
                value={{
                  startDate: values.schedule.reportPeriodStart,
                  endDate: values.schedule.reportPeriodEnd,
                }}
                calendarProps={{
                  startDatePicker: {
                    views: ['year', 'day'],
                    format: 'MM/DD/YYYY',
                    label: 'Start Date',
                    minDateTime: minimumStartDate,
                    maxDateTime: values.schedule.reportPeriodEnd,
                  },
                  endDatePicker: {
                    views: ['year', 'day'],
                    format: 'MM/DD/YYYY',
                    label: 'End Date',
                    disablePast: false,
                    minDateTime: values.schedule.reportPeriodStart,
                    maxDateTime: DateTimeParser.tz(timeZone),
                  },
                }}
                onChange={({ startDate, endDate }: any) => {
                  if (!isDateRangeAllowed({ startDate, endDate, maxAllowedRange: reportMaxDuration })) {
                    showAlert(
                      `Report can be generated for a maximum of ${reportMaxDuration} days.`,
                      AlertVariant.ERROR,
                    );
                  }
                  setFieldValue('schedule.reportPeriodStart', DateTimeParser.tz(startDate, timeZone).startOf('day'));
                  setFieldValue('schedule.reportPeriodEnd', DateTimeParser.tz(endDate, timeZone).endOf('day'));
                }}
              />
            </Field>
          )}
        </div>
      </div>
      {!isEditMode && (
        <CarterCheckbox
          checked={values.schedule.allowCreateSchedule}
          label="Create a Schedule"
          onChange={({ target }) => {
            const isChecked = target.checked;
            setValues(prev => ({
              ...prev,
              schedule: {
                ...prev.schedule,
                allowCreateSchedule: isChecked,
                ...(isChecked && {
                  allowNoEndDate: true,
                  scheduleFrequency: ReportScheduleFreq.Daily,
                  scheduleTime: ReportScheduleTime.Daily_0000,
                }),
              },
            }));
          }}
        />
      )}
      {values.schedule.allowCreateSchedule && (
        <div className={styles.schedule_container}>
          <div className={styles.schedule_wrapper}>
            <Field label="Frequency" required moreInfo="Frequency of Schedule Report Creation">
              <CarterSelect
                id="frequency"
                width="100%"
                options={REPORTING_FREQUENCIES}
                value={values.schedule.scheduleFrequency}
                clearable={false}
                onChange={e => {
                  const scheduleFrequency = e.target.value as ReportScheduleFreq;
                  if (scheduleFrequency) {
                    const scheduleTime = getTimeFrequencies(scheduleFrequency)[0].value;
                    setValues(prev => ({
                      ...prev,
                      schedule: {
                        ...prev.schedule,
                        scheduleFrequency,
                        scheduleTime,
                      },
                    }));
                  }
                }}
              />
            </Field>
            <Field label="When" required moreInfo="Time at which the scheduled report will be generated">
              <CarterSelect
                id="schedule.scheduleTime"
                width="100%"
                options={getTimeFrequencies(values.schedule.scheduleFrequency)}
                value={values.schedule.scheduleTime}
                clearable={false}
                onChange={e => {
                  setFieldValue('schedule.scheduleTime', e.target.value);
                }}
              />
            </Field>
          </div>
          <div className={styles.period_end_wrapper}>
            <Field label="Report Period" required moreInfo="End date for generating the Scheduled Report">
              <CarterRadioGroup
                radioFirst
                options={[
                  { label: 'No End Date', value: BOOLEAN_ENUM.YES },
                  {
                    label: 'Set up End Date ',
                    value: BOOLEAN_ENUM.NO,
                  },
                ]}
                className={styles.radio_wrapper}
                value={values.schedule.allowNoEndDate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                onValueChange={value => {
                  const allowNoEndDate = value === BOOLEAN_ENUM.YES;
                  setValues(prev => ({
                    ...prev,
                    schedule: {
                      ...prev.schedule,
                      allowNoEndDate,
                      scheduleEndDate: allowNoEndDate ? undefined : DateTimeParser().endOf('day'),
                    },
                  }));
                }}
              />
            </Field>

            {!values.schedule.allowNoEndDate && (
              <CarterDateRangePicker
                mode="single"
                timeZone={timeZone}
                className={styles.date_input}
                calendarProps={{
                  datePicker: {
                    disablePast: true,
                    format: DATE_FORMAT.MM_DD_YYYY,
                    views: ['year', 'day'],
                  },
                }}
                onChange={({ date }) => {
                  setFieldValue('schedule.scheduleEndDate', date.endOf('day'));
                }}
                value={{
                  date: values.schedule.scheduleEndDate
                    ? DateTimeParser(values.schedule.scheduleEndDate)
                    : DateTimeParser(),
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportDetailsForm;
