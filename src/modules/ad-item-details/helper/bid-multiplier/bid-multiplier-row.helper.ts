import {
  AdItem,
  AdItemTargetingPerformance,
  BidMultiplierScope,
  Creative,
  Maybe,
  StatusType,
  TargetingPerfDimension,
} from 'types';

export const TARGETED_PERF_DIMENSIONS: TargetingPerfDimension[] = [
  TargetingPerfDimension.KeywordTargeted,
  TargetingPerfDimension.PageCategoryTargeted,
];

export const isTargetedPerfDimension = (dimension: TargetingPerfDimension) =>
  TARGETED_PERF_DIMENSIONS.includes(dimension);

const stripKeywordDisplayToken = (value: string) => {
  const trimmed = value.trim();
  const singleQuotedMatch = trimmed.match(/^\['([^']*)'\]$/);
  if (singleQuotedMatch) {
    return singleQuotedMatch[1];
  }
  return trimmed.replace(/^['"]|['"]$/g, '');
};

export const getKeywordNameForBidMultiplierApi = (name?: Maybe<Array<string>>) => {
  if (!name?.length) return '';

  return name
    .flatMap(part => {
      const trimmed = part.trim();
      const multiKeywordMatch = trimmed.match(/^\[(.*)\]$/);
      if (multiKeywordMatch) {
        return multiKeywordMatch[1]
          .split(',')
          .map(token => stripKeywordDisplayToken(token))
          .filter(Boolean);
      }
      return [stripKeywordDisplayToken(trimmed)];
    })
    .join(', ');
};

export const getTargetingRowKey = (row: AdItemTargetingPerformance, scope: BidMultiplierScope) => {
  const matchingType = row.matchingType ?? '';
  const creativeKey = (row.creativeIds ?? []).join(',');
  if (scope === BidMultiplierScope.Category) {
    return `${row.categoryId ?? row.name?.[0] ?? ''}|${matchingType}|${creativeKey}`;
  }
  return `${getKeywordNameForBidMultiplierApi(row.name)}|${matchingType}|${creativeKey}`;
};

export type AdItemTargetingPerformanceTableRow = AdItemTargetingPerformance & { id: string };

export const withTargetingRowIds = (
  rows: AdItemTargetingPerformance[],
  scope: BidMultiplierScope,
): AdItemTargetingPerformanceTableRow[] =>
  rows.map(row => ({ ...row, id: getTargetingRowKey(row, scope) }));

export const isAdItemBidMultiplierActionable = (adItem?: Maybe<AdItem>) => {
  if (!adItem) return false;
  if (adItem.underReview) return false;
  return ![StatusType.Inactive, StatusType.Pending, StatusType.Completed].includes(adItem.status as StatusType);
};

export const isTargetingRowBidMultiplierSelectable = (
  row: AdItemTargetingPerformance,
  adItem?: Maybe<AdItem>,
) => {
  if (!isAdItemBidMultiplierActionable(adItem)) return false;
  if (row.bidMultiplierEnabled === false) return false;
  if (row.bidMultiplierEnabled === true) return true;
  return true;
};

export const getBidMultiplierScopeForDimension = (dimension: TargetingPerfDimension): BidMultiplierScope =>
  dimension === TargetingPerfDimension.PageCategoryTargeted ? BidMultiplierScope.Category : BidMultiplierScope.Keyword;

export const getCreativeRowKey = (creative: Creative) => String(creative.id);

export const isCreativeBidMultiplierSelectable = (creative: Creative, adItem?: Maybe<AdItem>) => {
  if (!isAdItemBidMultiplierActionable(adItem)) return false;
  if (creative.underReview) return false;
  return ![StatusType.Inactive, StatusType.Pending, StatusType.Completed].includes(creative.status as StatusType);
};
