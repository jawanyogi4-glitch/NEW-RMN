import React from 'react';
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

  // Check if this is a date field that's part of a date range pair
  const isDateRangeField = field.key === 'startDate' || field.key === 'endDate';
  const hasStartDate = allFields.some(f => f.key === 'startDate' && f.valueType === 'DATE');
  const hasEndDate = allFields.some(f => f.key === 'endDate' && f.valueType === 'DATE');
  const shouldRenderAsDateRange = isDateRangeField && hasStartDate && hasEndDate;

  // If this is endDate and we have both dates, skip rendering (will be handled by startDate)
  if (field.key === 'endDate' && shouldRenderAsDateRange) {
    return null;
  }

  // Determine the label based on whether it's a date range
  const label = shouldRenderAsDateRange && field.key === 'startDate' ? 'Date Range' : formatFieldLabel(field.key);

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
      if (shouldRenderAsDateRange && field.key === 'startDate') {
        const startDateValue = formValues['startDate'] || null;
        const endDateValue = formValues['endDate'] || null;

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
              onChange('startDate', dates.startDate);
              onChange('endDate', dates.endDate);
            }}
            disabled={disabled}
          />
        );
      }

      // If only one date field exists (either startDate or endDate), render single date picker
      if (!shouldRenderAsDateRange) {
        return (
          <DateRangePicker
            value={{
              startDate: value || null,
              endDate: null,
            }}
            calendarProps={{
              startDatePicker: {
                minDateTime: DateTimeParser.tz(timeZone),
              },
            }}
            onChange={dates => {
              onChange(field.key, dates.startDate);
            }}
            disabled={disabled}
          />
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

    // BOOLEAN
    if (field.valueType === 'BOOLEAN') {
      return (
        <CarterRadioGroup
          options={[
            { label: 'True', value: true },
            { label: 'False', value: false },
          ]}
          value={value}
          onValueChange={val => onChange(field.key, val)}
          disabled={disabled}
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
