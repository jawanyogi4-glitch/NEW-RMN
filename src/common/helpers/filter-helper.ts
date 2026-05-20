import { SelectOption } from '@/types/common';

export interface FilterConfig {
  key: string;
  mode?: 'single' | 'multiple';
  isSearch?: boolean;
  isDateRange?: boolean;
  customChecker?: (value: any) => boolean;
}

export interface FilterState {
  search?: string;
  [key: string]: any;
}

export interface GenericDateRangeState {
  startDate: any;
  endDate: any;
}

export const hasAnySelections = (
  filters: FilterState,
  filterConfigs: FilterConfig[],
  getFilterQuery: (
    key: string,
    mode?: 'single' | 'multiple',
  ) => SelectOption<string> | SelectOption<string>[] | undefined,
  selectedDate?: GenericDateRangeState,
): boolean => {
  const hasSearch = filters.search && filters.search.trim() !== '';
  if (hasSearch) return true;

  if (selectedDate) {
    const hasDateRange = selectedDate.startDate || selectedDate.endDate;
    if (hasDateRange) return true;
  }

  for (const config of filterConfigs) {
    const filterValue = getFilterQuery(config.key, config.mode);

    if (config.customChecker) {
      if (config.customChecker(filterValue)) return true;
      continue;
    }

    if (config.mode === 'multiple') {
      const hasMultiple = Array.isArray(filterValue) && filterValue.length > 0;
      if (hasMultiple) return true;
    } else {
      const hasSingle = filterValue && !Array.isArray(filterValue) && filterValue.value;
      if (hasSingle) return true;
    }
  }

  return false;
};

export const clearAllFilters = (
  router: any,
  preserveParams: string[] = [],
  defaultParams: Record<string, any> = {},
  clearFunctions: (() => void)[] = [],
): void => {
  const basePath = router.asPath.split('?')[0];
  const currentQuery = router.query;

  // Build query object with preserved parameters
  const preservedQuery: Record<string, any> = {};
  preserveParams.forEach(param => {
    if (currentQuery[param] !== undefined) {
      preservedQuery[param] = currentQuery[param];
    }
  });

  // Replace router query with preserved params + default params
  router.replace({
    pathname: basePath,
    query: {
      ...preservedQuery,
      ...defaultParams,
    },
  });

  // Execute local state clear functions
  clearFunctions.forEach(clearFn => {
    if (typeof clearFn === 'function') {
      clearFn();
    }
  });
};

export const getCommonFilterConfigs = (
  types: (
    | 'parent'
    | 'advertiser'
    | 'status'
    | 'adType'
    | 'bidType'
    | 'goalType'
    | 'user'
    | 'wallet'
    | 'sharedWallet'
  )[],
): FilterConfig[] => {
  const configMap: Record<string, FilterConfig> = {
    parent: { key: 'parent', mode: 'single' },
    advertiser: { key: 'advertiser', mode: 'multiple' },
    status: { key: 'status', mode: 'single' },
    adType: { key: 'adType', mode: 'multiple' },
    bidType: { key: 'bidType', mode: 'single' },
    goalType: { key: 'goalType', mode: 'single' },
    user: { key: 'user', mode: 'single' },
    wallet: { key: 'wallet', mode: 'single' },
    sharedWallet: { key: 'sharedWallet', mode: 'single' },
  };

  return types.map(type => configMap[type]).filter(Boolean);
};

export const createFilterManager = (
  getFilterQuery: (
    key: string,
    mode?: 'single' | 'multiple',
  ) => SelectOption<string> | SelectOption<string>[] | undefined,
  filterConfigs: FilterConfig[],
  filters: FilterState,
  selectedDate?: GenericDateRangeState,
  router?: any,
) => {
  return {
    hasAnySelections: () => hasAnySelections(filters, filterConfigs, getFilterQuery, selectedDate),
    createClearAllFilters: (
      preserveParams: string[] = [],
      defaultParams: Record<string, any> = {},
      clearFunctions: (() => void)[] = [],
    ) => {
      if (!router) {
        return () => {};
      }
      return () => clearAllFilters(router, preserveParams, defaultParams, clearFunctions);
    },
  };
};
