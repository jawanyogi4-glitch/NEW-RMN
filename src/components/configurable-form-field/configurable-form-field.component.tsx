import { DateTimePickerProps } from '@mui/x-date-pickers/DateTimePicker';
import { CarterInput, CarterMultiSelect, CarterSelect, Typography } from 'shyftlabs-dsl';
import { EditableTypedTranslation, Maybe } from 'types';
import DatePicker, { DatePickerType } from '@/components/date-picker/date-picker/date-picker.component';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import Field from '@/components/field/field.component';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import {
  areEditableFieldSelectableValuesEqual,
  formatEditableFieldDisplayValue,
  formatFieldLabel,
  mapPossibleValuesToOptions,
} from '@/modules/social-campaign-forms/helpers/dsp-translation-field.helper';
import { toTitleCase, truncateString } from '@/common/helpers';
import { parseKeywordInsertEvent } from '@/common/helpers/keyword-input.helper';
import styles from './configurable-form-field.module.scss';

const MULTI_SELECT_TRIM_LENGTH = 50;

const formatMultiSelectItemLabel = (item: unknown): string => {
  const text = formatEditableFieldDisplayValue(item).trim();
  if (!text) return text;
  if (/^https?:\/\//i.test(text)) {
    return truncateString(text, MULTI_SELECT_TRIM_LENGTH) ?? text;
  }
  return toTitleCase(text);
};

const renderMultiSelectItemLabel = (item: unknown) => (
  <Typography trimLength={MULTI_SELECT_TRIM_LENGTH}>{formatMultiSelectItemLabel(item)}</Typography>
);

export type ConfigurableFormFieldDatePickerProps = {
  withTimezone?: boolean;
  pickerType?: DatePickerType;
  dateOnly?: boolean;
  calendarProps?: Omit<DateTimePickerProps<DateTimeType>, 'onChange' | 'value' | 'viewRenderers'>;
};

export type ConfigurableFormFieldKeywordProps = {
  list: string[];
  isLoading: boolean;
  handleSearch: (query: string) => void;
  handleScroll: () => void;
  localList: string[];
  onLocalListAdd: (items: string[]) => void;
};

const getDatePickerDisplayValue = (
  value: unknown,
  pickerType: DatePickerType,
  timeZone: string,
): Maybe<DateTimeType> => {
  if (value == null || value === '') return null;

  const dateValue = value as string | DateTimeType | Date;

  if (pickerType === 'endDate' && !DateUtils.isEOD(dateValue, timeZone)) {
    return DateTimeParser.utc(dateValue).add(1, 'second');
  }

  return DateTimeParser.tz(dateValue, timeZone);
};

const getFormattedValue = (value: unknown): string => formatEditableFieldDisplayValue(value);

const KEYWORD_FIELD_KEYS = new Set(['searchKeywords', 'negativeKeywords']);

interface ConfigurableFormFieldProps {
  field: EditableTypedTranslation;
  value: unknown;
  onChange: (value: unknown) => void;
  additionalProps?: ConfigurableFormFieldDatePickerProps;
  /** Hides time on DATE fields. Used for DV360 channel-status campaign/ad-item edits. */
  dateOnly?: boolean;
  errorMessage?: string;
  keywordSearchProps?: ConfigurableFormFieldKeywordProps;
}

const ConfigurableFormField: React.FC<ConfigurableFormFieldProps> = ({
  field,
  value,
  onChange,
  additionalProps,
  dateOnly = false,
  errorMessage,
  keywordSearchProps,
}) => {
  const { timeZone } = useAccount();
  const disabled = !field.isEditable;
  const label = formatFieldLabel(field.key);

  const renderInput = () => {
    const valueType = field.valueType?.toUpperCase();

    if (KEYWORD_FIELD_KEYS.has(field.key)) {
      const selectedValues = Array.isArray(value) ? (value as string[]) : [];

      const handleKeywordInsert = (e: any) => {
        const newKeywords = parseKeywordInsertEvent(e, selectedValues);
        if (newKeywords.length) {
          onChange([...selectedValues, ...newKeywords]);
          keywordSearchProps?.onLocalListAdd(newKeywords);
        }
      };

      const options = keywordSearchProps
        ? [...keywordSearchProps.localList, ...keywordSearchProps.list]
        : selectedValues;

      return (
        <CarterMultiSelect
          freeSolo
          disabled={disabled}
          value={selectedValues}
          options={options}
          loading={keywordSearchProps?.isLoading}
          handleSearch={keywordSearchProps?.handleSearch}
          handleScroll={keywordSearchProps?.handleScroll}
          isOptionEqualToValue={(opt, val) => opt === val}
          onChange={(e, selected, reason) => {
            if (reason === 'createOption') {
              handleKeywordInsert(e);
            } else {
              onChange(selected);
            }
          }}
          renderItem={item => <Typography>{item as string}</Typography>}
          placeholder={`Add ${label}`}
          inputProps={{
            helperText: !keywordSearchProps?.list.length ? 'Press Enter to add keyword' : '',
          }}
        />
      );
    }

    if (valueType === 'DATE' || additionalProps) {
      const {
        withTimezone = true,
        pickerType = 'startDate',
        dateOnly: dateOnlyFromProps = false,
        calendarProps,
      } = additionalProps ?? {};

      return (
        <DatePicker
          value={getDatePickerDisplayValue(value, pickerType, timeZone)}
          withTimezone={withTimezone}
          pickerType={pickerType}
          dateOnly={dateOnly || dateOnlyFromProps}
          onChange={date => onChange(date)}
          disabled={disabled}
          calendarProps={calendarProps}
        />
      );
    }

    if (valueType === 'ARRAY' || Array.isArray(value) || field.possibleValues?.length) {
      const possibleValues = field.possibleValues;
      const options = mapPossibleValuesToOptions(possibleValues ?? []);

      if (field.isMultiValued || Array.isArray(value)) {
        const selectedValues = Array.isArray(value) ? value : [];
        return (
          <div className={styles.multi_select}>
            <CarterMultiSelect
              options={options.map(o => o.value)}
              value={selectedValues}
              disabled={disabled}
              isOptionEqualToValue={areEditableFieldSelectableValuesEqual}
              onChange={(_e, selected) => onChange(selected)}
              renderItem={renderMultiSelectItemLabel}
              chipProps={{
                containerProps: {
                  className: styles.chips_wrapper,
                },
                getLabel: renderMultiSelectItemLabel,
              }}
              placeholder={`Select ${label}`}
            />
          </div>
        );
      }

      return (
        <CarterSelect
          options={options}
          readOnly
          value={value as string}
          fallbackLabel={getFormattedValue(value)}
          onChange={e => onChange(e.target.value)}
          placeholder={`Select ${label}`}
          disabled={disabled}
        />
      );
    }

    if (valueType === 'NUMBER') {
      return (
        <CarterInput
          type="number"
          value={(value as string) ?? ''}
          disabled={disabled}
          onChange={e => {
            const parsed = Number.parseFloat(e.target.value);
            onChange(Number.isNaN(parsed) ? '' : parsed);
          }}
          placeholder={`Enter ${label}`}
        />
      );
    }

    return (
      <CarterInput
        value={getFormattedValue(value)}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        placeholder={`Enter ${label}`}
        {...(valueType === 'CURRENCY' && {
          iconProps: {
            start: [{ icon: <Typography>$</Typography> }],
            end: [{ icon: <Typography>USD</Typography> }],
          },
        })}
      />
    );
  };

  return (
    <Field label={label} required={field.isEditable} errorMessage={errorMessage}>
      {renderInput()}
    </Field>
  );
};

export default ConfigurableFormField;
