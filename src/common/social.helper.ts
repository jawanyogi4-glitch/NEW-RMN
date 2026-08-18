export const budgetDivideByHundred = (value: number) => {
  return Number(value || 0) / 100;
};

/** Cost metrics shown in unified/offsite tables. `totalCost` is labeled "Total Spend". */
export const SOCIAL_COST_METRIC_KEYS = ['mediaCost', 'platformCost', 'totalCost'] as const;
export type SocialCostMetricKey = (typeof SOCIAL_COST_METRIC_KEYS)[number];

export const getSocialCostColumnHeader = (key: SocialCostMetricKey): string =>
  key === 'totalCost' ? 'Total Spend' : key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());

export const budgetMultiplyByHundred = (value: any): number => {
  if (value === null || value === undefined || value === '') {
    return 0;
  }

  const numValue = Number(value);
  if (isNaN(numValue)) {
    return 0;
  }

  const preciseValue = parseFloat(numValue.toFixed(2));
  return Math.round(preciseValue * 100);
};
