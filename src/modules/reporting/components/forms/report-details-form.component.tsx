import { Checkbox, DatePicker, Select, TextField } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { ReportScheduleFreq, ReportScheduleTime } from 'types';
import DateTimeParser from '@/lib/date-time-parser';
import { isDateRangeAllowed } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccount from '@/contexts/account/account-data.hook';
import { getTimeFrequencies, REPORTING_FREQUENCIES } from '@/common/picker-options';
import { BOOLEAN_ENUM, DATE_FORMAT } from '@/common/constants';
import CarterDateTimeRangePicker from '@/components/carter-date-time-range-picker/carter-date-time-range-picker.component';
import { getTouchedFieldError } from '@/common/form-helper';
import styles from '../../styles/forms/report-details-form.module.scss';
import { TReportForm } from '../../helper/report';
import ReportRadioGroup from './common/report-radio-group.component';
import ReportField from './common/report-field.component';

interface IReportDetailsForm {
  isEditMode: boolean;
}

const ReportDetailsForm: React.FC<IReportDetailsForm> = props => {
  const { isEditMode } = props;
  const { pickerMinDate, reportMaxDuration } = useConfigs();
  const { timeZone, account } = useAccount();

  const { touched, errors, values, setFieldValue, setValues } = useFormikContext<TReportForm>();

  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : DateTimeParser(pickerMinDate);
  const nameError = getTouchedFieldError(touched, errors, 'name');

  const exceedsMaxDuration = !isDateRangeAllowed({
    startDate: values.schedule.reportPeriodStart,
    endDate: values.schedule.reportPeriodEnd,
    maxAllowedRange: reportMaxDuration,
  });

  return (
    <div className={styles.container}>
      <div className={styles.row}>
        <TextField
          id="name"
          name="name"
          type="text"
          className={styles.field}
          placeholder="Enter a name for report"
          label={{ label: 'Name', required: true }}
          value={values.name}
          onChange={({ target }) => setFieldValue('name', target.value)}
          validationState={nameError ? 'error' : 'none'}
          helperText={nameError}
          data-testid="reporting-name-input"
        />
        <div className={styles.field}>
          {!values.schedule.allowCreateSchedule && (
            <ReportField
              label="Report Period"
              required
              errorMessage={
                exceedsMaxDuration ? `Report can be generated for a maximum of ${reportMaxDuration} days.` : undefined
              }
            >
              <CarterDateTimeRangePicker
                showHours={false}
                dateFormat={DATE_FORMAT.MMM_DD_YYYY}
                timeZone={timeZone}
                startMinimumDate={minimumStartDate}
                startMaximumDate={values.schedule.reportPeriodEnd}
                endMinimumDate={values.schedule.reportPeriodStart}
                endMaximumDate={DateTimeParser.tz(timeZone)}
                value={{
                  startDate: values.schedule.reportPeriodStart,
                  endDate: values.schedule.reportPeriodEnd,
                }}
                onChange={({ startDate, endDate }) => {
                  setValues(prev => ({
                    ...prev,
                    schedule: {
                      ...prev.schedule,
                      reportPeriodStart: startDate
                        ? DateTimeParser.tz(startDate, timeZone).startOf('day')
                        : prev.schedule.reportPeriodStart,
                      reportPeriodEnd: endDate
                        ? DateTimeParser.tz(endDate, timeZone).endOf('day')
                        : prev.schedule.reportPeriodEnd,
                    },
                  }));
                }}
              />
            </ReportField>
          )}
        </div>
      </div>

      {!isEditMode && (
        <div className={styles.schedule_toggle}>
          <Checkbox
            id="allow-create-schedule"
            label="Create a Schedule"
            checked={values.schedule.allowCreateSchedule}
            onCheckedChange={isChecked => {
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
        </div>
      )}

      {values.schedule.allowCreateSchedule && (
        <div className={styles.schedule_container}>
          <div className={styles.schedule_wrapper}>
            <div className={styles.schedule_item}>
              <Select
                type="single"
                readOnly
                placeholder="Select frequency of report"
                label={{
                  label: 'Frequency',
                  required: true,
                  tooltip: 'Frequency of Schedule Report Creation',
                }}
                value={values.schedule.scheduleFrequency}
                list={{ options: REPORTING_FREQUENCIES }}
                onValueChange={value => {
                  const scheduleFrequency = value as ReportScheduleFreq;
                  if (!scheduleFrequency) return;
                  setValues(prev => ({
                    ...prev,
                    schedule: {
                      ...prev.schedule,
                      scheduleFrequency,
                      scheduleTime: getTimeFrequencies(scheduleFrequency)[0].value,
                    },
                  }));
                }}
              />
            </div>
            <div className={styles.schedule_item}>
              <ReportRadioGroup
                label="Report Period"
                required
                tooltip="End date for generating the Scheduled Report"
                options={[
                  { label: 'No End Date', value: BOOLEAN_ENUM.YES },
                  { label: 'Set up End Date', value: BOOLEAN_ENUM.NO },
                ]}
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
            </div>
          </div>

          <div className={styles.schedule_wrapper}>
            <div className={styles.schedule_item}>
              <Select
                type="single"
                readOnly
                placeholder="Select time of report"
                label={{
                  label: 'When',
                  required: true,
                  tooltip: 'Time at which the scheduled report will be generated',
                }}
                value={values.schedule.scheduleTime}
                list={{ options: getTimeFrequencies(values.schedule.scheduleFrequency) }}
                onValueChange={value => setFieldValue('schedule.scheduleTime', value)}
              />
            </div>
            <div className={styles.schedule_item}>
              {!values.schedule.allowNoEndDate && (
                <DatePicker
                  timezone={timeZone}
                  valueOutput="timezone"
                  placeholder="Select end date"
                  minimumDate={DateTimeParser.tz(timeZone).toDate()}
                  formatDate={date => DateTimeParser.tz(date, timeZone).format(DATE_FORMAT.MMM_DD_YYYY)}
                  value={
                    values.schedule.scheduleEndDate ? DateTimeParser(values.schedule.scheduleEndDate).toDate() : null
                  }
                  onDateChange={date => {
                    if (date) {
                      setFieldValue('schedule.scheduleEndDate', DateTimeParser.tz(date, timeZone).endOf('day'));
                    }
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportDetailsForm;
