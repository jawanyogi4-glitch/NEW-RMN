import { mutate } from 'swr';

export const KEYWORD_TARGETING_PERFORMANCE_SWR_KEYS = [
  'keyword-targeting-data-overview',
  'keyword-targeting-heatmap-performance',
  'keyword-targeting-performance-list',
] as const;

export const CATEGORY_TARGETING_PERFORMANCE_SWR_KEYS = [
  'page-category-targeting-data-overview',
  'page-category-targeting-heatmap-performance',
  'page-category-targeting-performance-list',
] as const;

const isSwrKeyMatch = (cacheKey: unknown, keys: readonly string[]) =>
  typeof cacheKey === 'object' &&
  cacheKey !== null &&
  'key' in cacheKey &&
  keys.includes((cacheKey as { key: string }).key);

export const mutateAdItemTargetingPerformanceByKeys = (keys: readonly string[]) =>
  mutate((cacheKey: unknown) => isSwrKeyMatch(cacheKey, keys), undefined, { revalidate: true });
