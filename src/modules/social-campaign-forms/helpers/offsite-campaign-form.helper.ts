import * as yup from 'yup';
import { EditableTypedTranslation } from 'types';
import { formatFieldLabel } from './dsp-translation-field.helper';

const OFFSITE_CAMPAIGN_DATE_FIELD_KEYS = new Set(['startDate', 'endDate']);

export const isOffsiteCampaignDateField = (field: EditableTypedTranslation) =>
  OFFSITE_CAMPAIGN_DATE_FIELD_KEYS.has(field.key) || field.valueType === 'DATE';

export const groupOffsiteCampaignFields = (translations: Array<EditableTypedTranslation>) => {
  const basicFieldsKeys = new Set([
    'name',
    'adAccountId',
    'advertiserId',
    'objective',
    'objectiveType',
    'campaignType',
  ]);
  const timeFieldsKeys = new Set(['startDate', 'endDate', 'scheduleStartTime', 'scheduleEndTime', 'timezone']);

  const budgetFieldsKeys = new Set(['budgetMode', 'budgetOptimizeOn', 'budget', 'currency']);

  const groupedFields = translations.reduce(
    (acc, field) => {
      if (basicFieldsKeys.has(field.key)) {
        acc.basicFields.push(field);
      } else if (timeFieldsKeys.has(field.key) || field.valueType === 'DATE') {
        acc.timeFields.push(field);
      } else if (budgetFieldsKeys.has(field.key) || field.valueType === 'CURRENCY' || field.type === 'BID_AND_BUDGET') {
        acc.budgetFields.push(field);
      } else {
        acc.otherFields.push(field);
      }
      return acc;
    },
    {
      basicFields: [] as Array<EditableTypedTranslation>,
      timeFields: [] as Array<EditableTypedTranslation>,
      otherFields: [] as Array<EditableTypedTranslation>,
      budgetFields: [] as Array<EditableTypedTranslation>,
    },
  );

  return groupedFields;
};

export const isEditableFieldValueEmpty = (value: unknown, field: EditableTypedTranslation): boolean => {
  if (value == null) return true;

  const valueType = field.valueType?.toUpperCase();

  if (field.isMultiValued || valueType === 'ARRAY') {
    return !Array.isArray(value) || value.length === 0;
  }

  if (valueType === 'BOOLEAN') {
    return false;
  }

  if (valueType === 'NUMBER' || valueType === 'CURRENCY') {
    return value === '' || (typeof value === 'number' && Number.isNaN(value));
  }

  if (valueType === 'DATE') {
    return value === '';
  }

  if (typeof value === 'string') {
    return value.trim() === '';
  }

  return false;
};

export const createOffsiteCampaignValidationSchema = (translations: Array<EditableTypedTranslation>) => {
  const shape = translations
    .filter(field => field.isEditable)
    .reduce<Record<string, yup.AnySchema>>((acc, field) => {
      const label = formatFieldLabel(field.key);
      const message = `${label} is required`;

      acc[field.key] = yup.mixed().test('required', message, value => !isEditableFieldValueEmpty(value, field));

      return acc;
    }, {});

  return yup.object().shape(shape);
};
