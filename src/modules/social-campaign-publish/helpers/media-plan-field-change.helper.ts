import React from 'react';
import { MediaPlanFieldChange } from 'types';
import { formatMediaPlanDisplayValue, numericHelper } from '@/common/helpers';
import { budgetDivideByHundred } from '@/common/social.helper';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import { formatConfirmDateField } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';

export { findFieldChange } from '@/modules/social-campaign-details/helpers/republish-pending-changes.helper';

const isDateField = (fieldKey: string) => /date/i.test(fieldKey);

const isBudgetField = (fieldKey: string) => /budget/i.test(fieldKey);

export const formatFieldChangeValue = (
  value: unknown,
  fieldKey?: string,
  timeZone?: string,
): React.ReactNode => {
  if (value === null || value === undefined || value === '') return '—';

  if (fieldKey && isDateField(fieldKey) && typeof value === 'string') {
    if (timeZone) {
      return formatConfirmDateField(value, timeZone);
    }
    const parsed = DateTimeParser.utc(value);
    return parsed.isValid() ? parsed.format(DATE_FORMAT.MMM_DD_YYYY) : value;
  }

  if (fieldKey && isBudgetField(fieldKey) && (typeof value === 'number' || typeof value === 'string')) {
    const numeric = typeof value === 'number' ? budgetDivideByHundred(value) : Number(value);
    if (!Number.isNaN(numeric)) {
      return numericHelper(numeric, { append: '$', includeZero: true });
    }
  }

  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return formatMediaPlanDisplayValue(value);
  if (Array.isArray(value)) {
    return value.map(item => formatFieldChangeValue(item, fieldKey, timeZone)).join(', ');
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

export const getEntityFieldChange = (
  versionFieldChanges: MediaPlanFieldChange[] | null | undefined,
  fieldKey: string,
  dspFieldKey?: string | null,
): MediaPlanFieldChange | undefined => {
  if (!versionFieldChanges?.length) return undefined;

  const byField = versionFieldChanges.find(change => change.field === fieldKey);
  if (!byField) return undefined;

  if (dspFieldKey && byField.dspFieldKey && byField.dspFieldKey !== dspFieldKey) {
    return undefined;
  }

  return byField;
};
