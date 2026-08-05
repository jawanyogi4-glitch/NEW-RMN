import isEqual from 'lodash/isEqual';
import { EditableTypedTranslation } from 'types';
import { budgetDivideByHundred, budgetMultiplyByHundred } from '@/common/social.helper';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { toTitleCase } from '@/common/helpers';
import { DATE_FORMAT } from '@/common/constants';
import { DspTranslation, DspTranslationFieldGroup } from '../types/dsp-translation.types';

/**
 * Formats camelCase field keys to readable labels
 * Example: pacingType -> Pacing Type
 */
export const formatFieldLabel = (key: string): string => {
  return key
    .replace(/([A-Z])/g, ' $1') // Add space before each capital letter
    .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
    .trim();
};

/**
 * Groups dspTranslations into logical sections for ad item forms
 * Only returns editable fields
 */
export const groupAdItemFields = (translations: DspTranslation[]): DspTranslationFieldGroup => {
  // Filter to only show editable fields
  const editableTranslations = translations.filter(t => t.isEditable);

  const adItemFields = ['name', 'startDate', 'endDate'];
  const budgetFields = [
    'lifetimeBudget',
    'dailyBudget',
    'bidStrategy',
    'goalType',
    'billingStrategy',
    'frequencyCap',
    'frequencyCapPeriod',
    'pacingType',
  ];
  const targetingFields = ['ageMin', 'ageMax', 'genders', 'platforms', 'devices', 'geolocations', 'placements'];

  return {
    adItem: editableTranslations.filter(t => adItemFields.includes(t.key)),
    budget: editableTranslations.filter(t => budgetFields.includes(t.key)),
    targeting: editableTranslations.filter(t => targetingFields.includes(t.key)),
    other: editableTranslations.filter(
      t => !adItemFields.includes(t.key) && !budgetFields.includes(t.key) && !targetingFields.includes(t.key),
    ),
  };
};

/**
 * Groups dspTranslations for campaign forms
 * Returns all editable and non-editable fields
 */
export const groupCampaignFields = (translations: DspTranslation[]) => {
  const editable = translations.filter(t => t.isEditable);
  const readonly = translations.filter(t => !t.isEditable);

  return { editable, readonly };
};

/**
 * Converts dspTranslations array to a flat key-value object for Formik initial values
 * Currency values are divided by 100 (cents to dollars)
 */
export const dspTranslationsToFormValues = (translations: DspTranslation[]): Record<string, any> => {
  return translations.reduce((acc, field) => {
    // Convert cents to dollars for currency fields
    if (field.valueType === 'CURRENCY' && field.value !== null && field.value !== undefined) {
      acc[field.key] = budgetDivideByHundred(field.value);
    } else {
      acc[field.key] = field.value;
    }
    return acc;
  }, {} as Record<string, any>);
};

/**
 * Converts form values back to dspTranslations format for API submission
 * Currency values are multiplied by 100 (dollars to cents)
 * Returns only key and value pairs as required by the API
 */
export const formValuesToDspTranslations = (
  formValues: Record<string, any>,
  originalTranslations: DspTranslation[],
): Array<{ key: string; value: any }> => {
  return originalTranslations.map(field => {
    let value = formValues[field.key] !== undefined ? formValues[field.key] : field.value;

    // Convert dollars to cents for currency fields
    if (field.valueType === 'CURRENCY' && value !== null && value !== undefined) {
      value = budgetMultiplyByHundred(value);
    }

    return {
      key: field.key,
      value,
    };
  });
};

const EDITABLE_FIELD_DISPLAY_KEYS = ['label', 'name', 'displayName', 'title', 'type', 'value', 'id', 'key'] as const;

/** Stable primitive for matching select/multi-select options to stored object values. */
export const normalizeEditableFieldComparableValue = (item: unknown): unknown => {
  if (item == null || typeof item !== 'object' || Array.isArray(item)) {
    return item;
  }

  const record = item as Record<string, unknown>;
  for (const key of EDITABLE_FIELD_DISPLAY_KEYS) {
    const candidate = record[key];
    if (candidate != null && candidate !== '') {
      return candidate;
    }
  }

  return JSON.stringify(record);
};

/** Human-readable label for translation values that may be objects (e.g. DV360 exit events). */
export const formatEditableFieldDisplayValue = (value: unknown): string => {
  if (value == null || value === '') return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);

  if (Array.isArray(value)) {
    return value
      .map(item => formatEditableFieldDisplayValue(item))
      .filter(Boolean)
      .join(', ');
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of EDITABLE_FIELD_DISPLAY_KEYS) {
      const candidate = record[key];
      if (candidate != null && candidate !== '') {
        return formatEditableFieldDisplayValue(candidate);
      }
    }

    return Object.entries(record)
      .map(([key, val]) => `${key}: ${formatEditableFieldDisplayValue(val)}`)
      .join(', ');
  }

  return String(value);
};

export const areEditableFieldSelectableValuesEqual = (left: unknown, right: unknown): boolean =>
  normalizeEditableFieldComparableValue(left) === normalizeEditableFieldComparableValue(right);

/**
 * Maps enum options to select/radio options format
 */
export const mapPossibleValuesToOptions = (
  possibleValues: string[] | null | unknown[],
): Array<{ label: string; value: string | number }> => {
  if (!possibleValues) return [];
  return possibleValues.map(value => {
    if (value != null && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      const optionValue = normalizeEditableFieldComparableValue(value);
      const labelSource = record.label ?? record.name ?? record.displayName ?? optionValue;
      const normalizedValue =
        typeof optionValue === 'number' ? optionValue : String(optionValue ?? '');
      return {
        label: toTitleCase(String(labelSource)),
        value: normalizedValue,
      };
    }

    return {
      label: toTitleCase(`${value}`),
      value: typeof value === 'number' ? value : String(value),
    };
  });
};

const normalizeEditableDateFieldForForm = (
  field: EditableTypedTranslation,
  timeZone: string,
): EditableTypedTranslation['value'] => {
  const { value } = field;
  if (field.key === 'endDate' && value != null && !DateUtils.isEOD(value as string | DateTimeType, timeZone)) {
    return DateTimeParser.utc(value as string | DateTimeType).add(1, 'second');
  }
  return value;
};

const normalizeEditableDateFieldForSubmit = (key: string, value: unknown, timeZone: string) => {
  if (key === 'endDate' && value != null) {
    return DateTimeParser.utc(value as string | DateTimeType, timeZone).format(`${DATE_FORMAT.DEFAULT}.SSS[Z]`);
  }
  if (key === 'startDate' && value != null) {
    return DateUtils.getStartDateInUTC(value as string | DateTimeType, timeZone);
  }
  return value;
};

export const editableTranslationsToFormValues = (
  translations: Array<EditableTypedTranslation>,
  timeZone?: string,
): Record<string, any> => {
  return translations.reduce((acc, field) => {
    if (field.valueType === 'CURRENCY') {
      if (Number.isNaN(Number(field.value))) {
        acc[field.key] = '';
      } else {
        acc[field.key] = budgetDivideByHundred(field.value);
      }
    } else if (field.valueType?.toUpperCase() === 'DATE' && timeZone) {
      acc[field.key] = normalizeEditableDateFieldForForm(field, timeZone);
    } else {
      acc[field.key] = field.value;
    }
    return acc;
  }, {} as Record<string, any>);
};

const normalizeEditableFieldValueForComparison = (
  value: unknown,
  field: EditableTypedTranslation,
  timeZone: string,
): unknown => {
  const valueType = field.valueType?.toUpperCase();

  if (valueType === 'DATE') {
    if (value == null || value === '') return value;
    return normalizeEditableDateFieldForSubmit(field.key, value, timeZone);
  }

  if (field.valueType === 'CURRENCY' && value !== null && value !== undefined) {
    return budgetMultiplyByHundred(value);
  }

  if (field.isMultiValued || valueType === 'ARRAY') {
    return Array.isArray(value) ? [...value].sort() : [];
  }

  return value;
};

export const areEditableFieldValuesEqual = (
  current: unknown,
  initial: unknown,
  field: EditableTypedTranslation,
  timeZone: string,
): boolean => {
  const normalizedCurrent = normalizeEditableFieldValueForComparison(current, field, timeZone);
  const normalizedInitial = normalizeEditableFieldValueForComparison(initial, field, timeZone);

  return isEqual(normalizedCurrent, normalizedInitial);
};

export const applyCanEditAllToTranslations = <T extends EditableTypedTranslation>(
  translations: T[],
  canEditAll: boolean,
): T[] => {
  if (!canEditAll) return translations;
  return translations.map(field => ({ ...field, isEditable: true }));
};

export const hasEditableTranslations = (translations: EditableTypedTranslation[]): boolean =>
  translations.some(field => field.isEditable);

export const getChangedEditableFormFieldKeys = (
  formValues: Record<string, unknown>,
  initialValues: Record<string, unknown>,
  translations: Array<EditableTypedTranslation>,
  timeZone: string,
): string[] => {
  return translations
    .filter(field => field.isEditable)
    .filter(field => !areEditableFieldValuesEqual(formValues[field.key], initialValues[field.key], field, timeZone))
    .map(field => field.key);
};

export const editableFormValuesToTranslations = (
  formValues: Record<string, any>,
  originalTranslations: Array<EditableTypedTranslation>,
  timeZone: string,
  fieldKeys?: string[],
): Array<{ key: string; value: unknown }> => {
  const translations = fieldKeys?.length
    ? originalTranslations.filter(field => fieldKeys.includes(field.key))
    : originalTranslations;

  return translations.map(field => {
    let value = formValues[field.key] !== undefined ? formValues[field.key] : field.value;

    if (field.valueType?.toUpperCase() === 'DATE') {
      value = normalizeEditableDateFieldForSubmit(field.key, value, timeZone);
    } else if (field.valueType === 'CURRENCY' && value !== null && value !== undefined) {
      value = budgetMultiplyByHundred(value);
    }

    return {
      key: field.key,
      value,
    };
  });
};
