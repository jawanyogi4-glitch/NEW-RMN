import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateTimePicker, DateTimePickerProps } from '@mui/x-date-pickers/DateTimePicker';
import { Maybe } from 'types';
import { carterColors } from 'shyftlabs-dsl';
import { DATE_FORMAT } from '@/common/constants';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import TimePicker from '../time-picker/time-picker.component';
import { DateUtils } from '../helper/date-utils';
import styles from './date-picker.module.scss';

export type DatePickerType = 'startDate' | 'endDate';

export interface IDatePicker {
  value?: Maybe<string | DateTimeType>;
  onChange: (value: Maybe<DateTimeType>) => void;
  withTimezone?: boolean;
  pickerType?: DatePickerType;
  disabled?: boolean;
  /** When true, only the calendar date can be edited (no time picker). Used for DV360 channel status edits. */
  dateOnly?: boolean;
  calendarProps?: Omit<DateTimePickerProps<DateTimeType>, 'onChange' | 'value' | 'viewRenderers'>;
}

const DatePicker: React.FC<IDatePicker> = props => {
  const {
    calendarProps,
    withTimezone = false,
    onChange,
    value: propValue,
    pickerType = 'startDate',
    disabled,
    dateOnly = false,
  } = props;
  const { timeZone } = useAccount();

  const dateValue = withTimezone
    ? DateTimeParser.isMoment(propValue)
      ? (propValue as DateTimeType).clone()
      : propValue
      ? DateTimeParser.tz(propValue, timeZone)
      : null
    : propValue
    ? DateTimeParser(propValue)
    : null;

  const handleChangeForPicker = (key: DatePickerType, date?: Maybe<DateTimeType>, time?: string) => {
    let newDate = date?.clone();
    if (dateOnly) {
      if (!newDate) {
        onChange(null);
        return;
      }
      newDate = key === 'endDate' ? newDate.endOf('day') : newDate.startOf('day');
    } else if (time) {
      const [hour, minute] = time.split(':');
      newDate?.set('hour', Number(hour)).set('minute', Number(minute));
    } else {
      const validatedHour = DateUtils.getHoursRange({
        selectedDate: newDate as DateTimeType,
        minDate: calendarProps?.minDateTime,
        maxDate: calendarProps?.maxDateTime,
      });
      if (validatedHour) {
        newDate = validatedHour;
      }
    }
    const finalDate = newDate?.set('seconds', 0)?.set('milliseconds', 0);
    onChange(finalDate ?? null);
  };

  const baseProps: DateTimePickerProps<DateTimeType> = {
    ...(withTimezone && { timezone: timeZone }),
    className: styles.date_picker,
    sx: {
      width: '100%',
      '& .MuiInputBase-root': {
        width: '100%',
        borderRadius: '8px',
        color: carterColors['text-800'],
        height: '40px',
        '&:hover': {
          borderColor: carterColors['grey-400'],
        },
        '& .MuiOutlinedInput-notchedOutline': {
          border: `1px solid ${carterColors['grey-300']}`,
          borderRadius: '5px',
        },
      },
    },
    slotProps: {
      popper: {
        sx: { zIndex: 1500 },
      },
      field: {
        readOnly: true,
      },
      toolbar: {
        hidden: true,
      },
      textField: {
        error: false,
        fullWidth: true,
      },
    },
    views: dateOnly ? ['year', 'month', 'day'] : ['year', 'day', 'hours'],
    format: dateOnly ? DATE_FORMAT.MMM_DD_YYYY : DATE_FORMAT.MMM_DD_YYYY_HH_MM,
  };

  return (
    <div className={styles.container}>
      <LocalizationProvider dateAdapter={AdapterMoment} dateLibInstance={DateTimeParser}>
        <DateTimePicker
          disabled={disabled}
          value={dateValue}
          onChange={date => handleChangeForPicker(pickerType, date)}
          {...baseProps}
          {...(calendarProps ?? {})}
          views={dateOnly ? ['year', 'month', 'day'] : calendarProps?.views ?? baseProps.views}
          format={dateOnly ? DATE_FORMAT.MMM_DD_YYYY : calendarProps?.format ?? baseProps.format}
          viewRenderers={
            dateOnly
              ? undefined
              : {
                  hours: config => (
                    <TimePicker type={pickerType} config={config} handleChangeForPicker={handleChangeForPicker} />
                  ),
                }
          }
        />
      </LocalizationProvider>
    </div>
  );
};

export default DatePicker;
