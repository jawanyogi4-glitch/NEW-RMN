export const CampaignFilters = [
  { label: 'Impressions', value: 'IMPRESSIONS' },
  { label: 'Clicks', value: 'CLICKS' },
  { label: 'CTR', value: 'CTR' },
];

const OFFSITE_TARGETING_SORT_FIELDS = new Set(['impressions', 'clicks', 'ctr', 'spend', 'roas', 'label']);

const OFFSITE_TARGETING_SORT_ALIASES: Record<string, string> = {
  name: 'label',
  spent: 'spend',
};

export const buildOffsiteTargetingPerformanceSortBy = (
  sortType: string | undefined,
  sortBy: string | undefined,
): string => {
  const st = sortType ?? '+';
  const raw = !sortBy || sortBy === 'name' ? 'label' : sortBy;
  const mapped = OFFSITE_TARGETING_SORT_ALIASES[raw] ?? raw;
  const field = OFFSITE_TARGETING_SORT_FIELDS.has(mapped) ? mapped : 'label';
  return `${st}${field}`;
};
