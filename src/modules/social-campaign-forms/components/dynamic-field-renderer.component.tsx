import React, { useMemo } from 'react';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import { CarterInput, CarterSelect, CarterRadioGroup, CarterCheckbox, Typography } from 'shyftlabs-dsl';
import Field from '@/components/field/field.component';
import FieldItem from '@/components/field-item/field-item.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import { DynamicFieldRendererProps } from '../types/dsp-translation.types';
import { formatFieldLabel, mapPossibleValuesToOptions } from '../helpers/dsp-translation-field.helper';
import styles from '../campaign/styles/offsite-campaign-edit-form.module.scss';

const DynamicFieldRenderer: React.FC<DynamicFieldRendererProps> = ({
  field,
  value,
  onChange,
  error,
  disabled,
  allFields = [],
  formValues = {},
}) => {
  const { timeZone } = useAccount();

  const datePairInfo = useMemo(() => {
    if (field.valueType !== 'DATE') return { isStart: false, isEnd: false, pairedKey: null };

    const key = field.key;
    const startEndPairs: [string, string][] = [
      ['startDate', 'endDate'],
      ['startTime', 'endTime'],
    ];

    for (const [s, e] of startEndPairs) {
      if (key === s || key === e) {
        const hasStart = allFields.some(f => f.key === s && f.valueType === 'DATE');
        const hasEnd = allFields.some(f => f.key === e && f.valueType === 'DATE');
        if (hasStart && hasEnd) {
          return { isStart: key === s, isEnd: key === e, pairedKey: key === s ? e : s, startKey: s, endKey: e };
        }
      }
    }

    const suffixes = ['StartDate', 'EndDate', 'StartTime', 'EndTime'];
    for (const suffix of suffixes) {
      if (key.endsWith(suffix)) {
        const prefix = key.slice(0, -suffix.length);
        const isStartSuffix = suffix.startsWith('Start');
        const counterSuffix = isStartSuffix ? suffix.replace('Start', 'End') : suffix.replace('End', 'Start');
        const startKey = isStartSuffix ? key : `${prefix}${counterSuffix}`;
        const endKey = isStartSuffix ? `${prefix}${counterSuffix}` : key;

        const hasStart = allFields.some(f => f.key === startKey && f.valueType === 'DATE');
        const hasEnd = allFields.some(f => f.key === endKey && f.valueType === 'DATE');
        if (hasStart && hasEnd) {
          return { isStart: key === startKey, isEnd: key === endKey, pairedKey: key === startKey ? endKey : startKey, startKey, endKey };
        }
        break;
      }
    }

    return { isStart: false, isEnd: false, pairedKey: null };
  }, [field.key, field.valueType, allFields]);

  const shouldRenderAsDateRange = datePairInfo.isStart || datePairInfo.isEnd;

  if (datePairInfo.isEnd && shouldRenderAsDateRange) {
    return null;
  }

  const displayName = (field.label?.trim() && field.label.trim()) || formatFieldLabel(field.key);
  const label = datePairInfo.isStart
    ? displayName.replace(/Start\s*(Date|Time)/, 'Start and End Date')
    : displayName;

  // Render read-only field if not editable
  if (!field.isEditable) {
    let displayValue = value;

    // Format value based on type for display
    if (field.valueType === 'DATE' && value) {
      displayValue = <DateTime date={value} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />;
    } else if (field.valueType === 'CURRENCY' && value !== null && value !== undefined) {
      displayValue = `$ ${Number(value).toFixed(2)}`;
    } else if (field.valueType === 'ARRAY' && Array.isArray(value)) {
      displayValue = value.join(', ');
    } else if (field.valueType === 'BOOLEAN') {
      displayValue = value ? 'True' : 'False';
    }

    return <FieldItem label={label} value={displayValue || '--'} />;
  }

  // Render appropriate input component based on field metadata
  const renderInput = () => {
    const commonProps = {
      value: value ?? '',
      disabled,
    };

    // ENUM with possible values
    if (field.valueType === 'ENUM' && field.possibleValues) {
      const options = mapPossibleValuesToOptions(field.possibleValues);

      // Multi-select checkboxes
      if (field.isMultiValued) {
        const selectedValues = Array.isArray(value) ? value : [];
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {options.map(option => (
              <CarterCheckbox
                key={option.value}
                label={option.label}
                checked={selectedValues.includes(option.value)}
                onChange={e => {
                  const isChecked = e.target.checked;
                  let newValues;
                  if (isChecked) {
                    // Add the value if not already present
                    newValues = selectedValues.includes(option.value)
                      ? selectedValues
                      : [...selectedValues, option.value];
                  } else {
                    // Remove the value
                    newValues = selectedValues.filter(v => v !== option.value);
                  }
                  onChange(field.key, newValues.length > 0 ? newValues : []);
                }}
                disabled={disabled}
              />
            ))}
          </div>
        );
      }

      // Single select dropdown or radio
      if (options.length <= 4) {
        return (
          <CarterRadioGroup
            options={options}
            value={value}
            onValueChange={val => onChange(field.key, val)}
            disabled={disabled}
            radioFirst
          />
        );
      }

      return (
        <CarterSelect
          options={options}
          value={value}
          onChange={val => {
            onChange(field.key, val?.target?.value);
          }}
          placeholder={`Select ${label}`}
          disabled={disabled}
        />
      );
    }

    // ARRAY with possible values
    if (field.valueType === 'ARRAY' && field.possibleValues) {
      const options = mapPossibleValuesToOptions(field.possibleValues);

      // Multi-select checkboxes
      if (field.isMultiValued) {
        const selectedValues = Array.isArray(value) ? value : [];
        return (
          <div className={styles.checkbox_group}>
            {options.map(option => (
              <CarterCheckbox
                key={option.value}
                label={option.label}
                checked={selectedValues.includes(option.value)}
                onChange={e => {
                  const isChecked = e.target.checked;
                  let newValues;
                  if (isChecked) {
                    // Add the value if not already present
                    newValues = selectedValues.includes(option.value)
                      ? selectedValues
                      : [...selectedValues, option.value];
                  } else {
                    // Remove the value
                    newValues = selectedValues.filter(v => v !== option.value);
                  }
                  onChange(field.key, newValues.length > 0 ? newValues : []);
                }}
                disabled={disabled}
              />
            ))}
          </div>
        );
      }

      // Single-select dropdown (ARRAY with single value)
      const singleValue = Array.isArray(value) && value.length > 0 ? value[0] : '';

      // Radio group for small number of options
      if (options.length <= 4) {
        return (
          <CarterRadioGroup
            options={options}
            value={singleValue}
            onValueChange={val => onChange(field.key, [val])}
            disabled={disabled}
            radioFirst
          />
        );
      }

      // Select dropdown for larger number of options
      return (
        <CarterSelect
          options={options}
          value={singleValue}
          onChange={val => {
            onChange(field.key, [val?.target?.value]);
          }}
          placeholder={`Select ${label}`}
          disabled={disabled}
        />
      );
    }

    if (field.valueType === 'DATE') {
      if (datePairInfo.isStart && datePairInfo.startKey && datePairInfo.endKey) {
        const startDateValue = formValues[datePairInfo.startKey] || null;
        const endDateValue = formValues[datePairInfo.endKey] || null;

        return (
          <DateRangePicker
            value={{
              startDate: startDateValue,
              endDate: endDateValue,
            }}
            calendarProps={{
              startDatePicker: {
                minDateTime: DateTimeParser.tz(timeZone),
              },
              endDatePicker: {
                minDateTime: startDateValue ? DateTimeParser.tz(startDateValue, timeZone) : DateTimeParser.tz(timeZone),
              },
            }}
            onChange={dates => {
              onChange(datePairInfo.startKey!, dates.startDate);
              onChange(datePairInfo.endKey!, dates.endDate);
            }}
            disabled={disabled}
          />
        );
      }

      if (!shouldRenderAsDateRange) {
        const dateValue = value ? DateTimeParser.tz(value, timeZone) : null;
        return (
          <LocalizationProvider dateAdapter={AdapterMoment} dateLibInstance={DateTimeParser}>
            <DateTimePicker
              value={dateValue}
              onChange={date => onChange(field.key, date)}
              minDateTime={DateTimeParser.tz(timeZone)}
              format={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
              disabled={disabled}
              slotProps={{ field: { readOnly: true }, toolbar: { hidden: true }, textField: { error: false } }}
              views={['year', 'day', 'hours']}
              ampmInClock
            />
          </LocalizationProvider>
        );
      }
    }

    // CURRENCY
    if (field.valueType === 'CURRENCY') {
      return (
        <CarterInput
          {...commonProps}
          type="number"
          min={0}
          value={value ?? ''}
          onChange={e => {
            const parsedValue = parseFloat(e.target.value);
            const finalValue = isNaN(parsedValue) ? 0 : Math.max(0, parsedValue);
            onChange(field.key, finalValue);
          }}
          placeholder={`Enter ${label}`}
          iconProps={{
            start: [{ icon: <Typography>$</Typography> }],
            end: [{ icon: <Typography>USD</Typography> }],
          }}
        />
      );
    }

    // NUMBER
    if (field.valueType === 'NUMBER') {
      return (
        <CarterInput
          {...commonProps}
          type="number"
          min={0}
          value={value ?? ''}
          onChange={e => {
            const parsedValue = parseFloat(e.target.value);
            const finalValue = isNaN(parsedValue) ? 0 : Math.max(0, parsedValue);
            onChange(field.key, finalValue);
          }}
          placeholder={`Enter ${label}`}
        />
      );
    }

    // BOOLEAN — Yes / No (horizontal radios under the field label)
    if (field.valueType === 'BOOLEAN') {
      return (
        <CarterRadioGroup
          radioFirst
          options={[
            { label: 'No', value: 'false' },
            { label: 'Yes', value: 'true' },
          ]}
          value={value === true || value === 'true' ? 'true' : 'false'}
          onValueChange={val => onChange(field.key, val === 'true')}
          disabled={disabled}
          textProps={{
            fontWeight: '500',
            fontSize: '14px',
          }}
        />
      );
    }

    // ARRAY without possible values (display as comma-separated string input)
    if (field.valueType === 'ARRAY') {
      const arrayValue = Array.isArray(value) ? value.join(', ') : '';
      return (
        <CarterInput
          value={arrayValue}
          onChange={e => {
            const newValue = e.target.value.split(',').map(v => v.trim());
            onChange(field.key, newValue);
          }}
          placeholder={`Enter ${label} (comma-separated)`}
          disabled={disabled}
        />
      );
    }

    // STRING (default)
    return (
      <CarterInput
        {...commonProps}
        onChange={e => onChange(field.key, e.target.value)}
        placeholder={`Enter ${label}`}
      />
    );
  };

  return (
    <Field label={label} errorMessage={error}>
      {renderInput()}
    </Field>
  );
};

export default DynamicFieldRenderer;
