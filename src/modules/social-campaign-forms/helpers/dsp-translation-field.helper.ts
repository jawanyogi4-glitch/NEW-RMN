import { budgetDivideByHundred, budgetMultiplyByHundred } from '@/common/social.helper';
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
 * Formats SNAKE_CASE enum values to readable labels
 * Example: NO_PACING -> No Pacing, COST_CAP -> Cost Cap
 */
export const formatEnumValue = (value: string): string => {
  return value
    .split('_') // Split by underscore
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Capitalize first letter of each word
    .join(' '); // Join with space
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

/**
 * Maps enum options to select/radio options format
 */
export const mapPossibleValuesToOptions = (possibleValues: string[] | null) => {
  if (!possibleValues) return [];
  return possibleValues.map(value => ({
    label: formatEnumValue(value),
    value: value,
  }));
};
