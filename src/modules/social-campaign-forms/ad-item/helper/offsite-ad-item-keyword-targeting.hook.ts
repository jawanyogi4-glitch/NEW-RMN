import { useMemo } from 'react';
import { useFormikContext } from 'formik';

export interface OffsiteAdItemKeywordRow {
  keyword: string;
  matchType: string;
}

interface UseOffsiteAdItemKeywordTargetingParams {
  fieldKey: string;
  value: unknown;
  defaultMatchType: string;
  onChange: (value: OffsiteAdItemKeywordRow[]) => void;
}

const normalizeKeywordRow = (item: unknown, defaultMatchType: string): OffsiteAdItemKeywordRow | null => {
  if (item == null) return null;

  if (typeof item === 'string') {
    const keyword = item.trim();
    return keyword ? { keyword, matchType: defaultMatchType } : null;
  }

  if (typeof item === 'object') {
    const record = item as Record<string, unknown>;
    const keyword = typeof record.keyword === 'string' ? record.keyword.trim() : '';
    if (!keyword) return null;
    const matchType = typeof record.matchType === 'string' && record.matchType ? record.matchType : defaultMatchType;
    return { keyword, matchType };
  }

  return null;
};

const rowsFromValue = (value: unknown, defaultMatchType: string): OffsiteAdItemKeywordRow[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map(item => normalizeKeywordRow(item, defaultMatchType))
    .filter((row): row is OffsiteAdItemKeywordRow => row !== null);
};

export const useOffsiteAdItemKeywordTargeting = ({
  fieldKey,
  value,
  defaultMatchType,
  onChange,
}: UseOffsiteAdItemKeywordTargetingParams) => {
  const { setFieldTouched } = useFormikContext<Record<string, unknown>>();

  const rows = useMemo(() => rowsFromValue(value, defaultMatchType), [value, defaultMatchType]);

  const existingKeywordsLower = useMemo(() => new Set(rows.map(row => row.keyword.toLowerCase())), [rows]);

  const updateRows = (next: OffsiteAdItemKeywordRow[]) => {
    setFieldTouched(fieldKey, true);
    onChange(next);
  };

  /** Adds new, de-duplicated (case-insensitive) keywords with the current default match type. Returns count added. */
  const handleAddKeywords = (rawKeywords: string[]): number => {
    const seen = new Set(existingKeywordsLower);
    const additions: OffsiteAdItemKeywordRow[] = [];

    rawKeywords.forEach(raw => {
      const keyword = raw.trim();
      if (!keyword) return;
      const key = keyword.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      additions.push({ keyword, matchType: defaultMatchType });
    });

    if (additions.length) updateRows([...rows, ...additions]);
    return additions.length;
  };

  const handleMatchTypeChange = (keyword: string, matchType: string) => {
    updateRows(rows.map(row => (row.keyword === keyword ? { ...row, matchType } : row)));
  };

  const handleRemove = (keyword: string) => {
    updateRows(rows.filter(row => row.keyword !== keyword));
  };

  /** Bulk-remove by keyword — used for the Table's checkbox-selection "Remove Selected" action. */
  const handleRemoveMany = (keywords: string[]) => {
    if (!keywords.length) return;
    const toRemove = new Set(keywords);
    updateRows(rows.filter(row => !toRemove.has(row.keyword)));
  };

  return {
    rows,
    handleAddKeywords,
    handleMatchTypeChange,
    handleRemove,
    handleRemoveMany,
  };
};
