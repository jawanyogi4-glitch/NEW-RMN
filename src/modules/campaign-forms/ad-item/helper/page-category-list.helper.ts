import unionBy from 'lodash/unionBy';
import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { OffsiteCategoriesQueryVariables, PageCategoriesQueryVariables, PageCategory } from 'types';
import PageCategoryService from '@/services/page-category/page-category.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { PageCategoryWithExact } from './ad-unit-placement-field.helper';

const usePageCategoryList = (category?: PageCategory, enableFetch: boolean = true) => {
  const pageCategoryService = useMemo(() => new PageCategoryService(), []);
  const [list, setList] = useState<PageCategory[]>([]);
  const isSearchList = useRef<boolean>(false);
  const [filters, setFilters] = useState<PageCategoriesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      level: (category?.level || 0) + 1,
      parentId: category?.sourceId || undefined,
    },
  });

  const { isLoading, isValidating, data } = useSWR(
    { filters, setList, enableFetch: enableFetch },
    payload =>
      payload.enableFetch ? pageCategoryService.getPageCategories(payload.filters, { silent: true }) : undefined,
    {
      onSuccess: response => {
        const categoryList = (response?.data?.pageCategories?.content as PageCategory[]) ?? [];
        if (filters.page !== 1) {
          setList(prev => unionBy(prev, categoryList, 'id'));
        } else {
          setList(categoryList);
        }
      },
    },
  );

  const totalCount = Number(data?.data?.pageCategories?.totalCount);

  const handleSearch = (search?: string, globalSearch: boolean = false) => {
    setList([]);
    const level = search ? undefined : (category?.level || 0) + 1;
    isSearchList.current = !!search;
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: search || undefined,
        ...(globalSearch && { level }),
      },
    }));
  };

  const handleScroll = () => {
    if (totalCount > list.length && !isLoading && !isValidating) {
      setFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list,
    isSearchList: isSearchList.current,
    isLoading: isLoading || isValidating,
    totalCount,
    hasNextPage: totalCount > list.length,
    handleSearch,
    handleScroll,
  };
};

const useUnifiedPageCategoryList = (category?: PageCategory) => {
  const unifiedCategoryService = useMemo(() => new UnifiedAdItemService(), []);
  const [list, setList] = useState<PageCategory[]>([]);
  const isSearchList = useRef<boolean>(false);
  const [filters, setFilters] = useState<OffsiteCategoriesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      level: (category?.level || 0) + 1,
      parentId: category?.sourceId || undefined,
    },
    sort: '+createdAt',
  });

  const { isLoading, isValidating, data } = useSWR(
    { filters, setList },
    payload => unifiedCategoryService.getOffsiteCategories(payload.filters, { silent: true }),
    {
      onSuccess: response => {
        const categoryList = (response?.content as PageCategory[]) ?? [];
        if (filters.page !== 1) {
          setList(prev => unionBy(prev, categoryList, 'id'));
        } else {
          setList(categoryList);
        }
      },
    },
  );

  const totalCount = Number(data?.totalCount);

  const handleSearch = (search?: string, globalSearch: boolean = false) => {
    setList([]);
    const level = search ? undefined : (category?.level || 0) + 1;
    isSearchList.current = !!search;
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: search || undefined,
        ...(globalSearch && { level }),
      },
    }));
  };

  const handleScroll = () => {
    if (totalCount > list.length && !isLoading && !isValidating) {
      setFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list,
    isSearchList: isSearchList.current,
    isLoading: isLoading || isValidating,
    totalCount,
    hasNextPage: totalCount > list.length,
    handleSearch,
    handleScroll,
  };
};

interface GroupedCategories {
  hierarchy: { sourceId: string; name: string; level: number }[];
  categories: PageCategoryWithExact[];
}

export const groupPageCategoriesByHierarchy = (categories: PageCategoryWithExact[]): GroupedCategories[] => {
  const roots: Record<string, GroupedCategories> = {};

  const level1Categories: PageCategoryWithExact[] = [];

  for (const category of categories) {
    if (category.level === 1) {
      // Only collect level 1 into special group
      level1Categories.push({ ...category, categories: [] } as any);
      continue; // IMPORTANT: don't add it to roots!
    }

    const fullHierarchy = [...category.hierarchy].sort((a, b) => Number(a?.level) - Number(b.level));

    const key = fullHierarchy.map(h => h.sourceId).join('->');

    if (!roots[key]) {
      roots[key] = {
        hierarchy: fullHierarchy,
        categories: [],
      };
    }

    roots[key].categories.push({ ...category, categories: [] } as any);
  }

  const grouped = Object.values(roots).sort((a, b) => {
    const nameA = a.hierarchy[0]?.name || '';
    const nameB = b.hierarchy[0]?.name || '';
    return nameA.localeCompare(nameB);
  });

  // Add a new group for all level 1 categories
  if (level1Categories.length > 0) {
    grouped.unshift({
      hierarchy: [],
      categories: level1Categories,
    });
  }

  return grouped;
};

export const getBreadCrumbForPageCategory = (
  hierarchy: Partial<{ sourceId: string; name: string; level: number }>[],
) => {
  let base = ['All'];
  if (hierarchy?.length > 0) {
    base = hierarchy
      .sort((a, b) => Number(a?.level) - Number(b.level))
      .reduce((acc: string[], curr: any) => {
        acc.push(curr.name);
        return acc;
      }, base);
  }
  return base;
};

type handlePageCategoryUpdateForFormOptions = {
  operation: 'add' | 'update' | 'remove';
  pageCategories?: Array<PageCategoryWithExact>;
  pageCategoriesExact?: Array<PageCategoryWithExact>;
};

export const handlePageCategoryUpdateForForm = (
  pageCategory: PageCategoryWithExact,
  config: handlePageCategoryUpdateForFormOptions,
): Record<'pageCategories' | 'pageCategoriesExact', Array<PageCategoryWithExact>> => {
  const { operation, pageCategories = [], pageCategoriesExact = [] } = config;
  const { isExact: _isExact, isGenerated: _isGenerated, ...category } = pageCategory;

  if (operation === 'add') {
    return {
      pageCategories: pageCategories?.concat(category),
      pageCategoriesExact,
    };
  }
  const isExact = pageCategoriesExact.some(item => item.sourceId === category.sourceId);
  if (operation === 'update') {
    if (isExact) {
      return {
        pageCategoriesExact: pageCategoriesExact.filter(item => item.sourceId !== category.sourceId),
        pageCategories: pageCategories.concat(category),
      };
    }
    return {
      pageCategories: pageCategories.filter(item => item.sourceId !== category.sourceId),
      pageCategoriesExact: pageCategoriesExact.concat(category),
    };
  }
  if (operation === 'remove') {
    if (isExact) {
      return {
        pageCategories,
        pageCategoriesExact: pageCategoriesExact.filter(prevItem => prevItem.sourceId !== category.sourceId),
      };
    }
    return {
      pageCategories: pageCategories?.filter(prevItem => prevItem.sourceId !== category.sourceId),
      pageCategoriesExact,
    };
  }
  return {
    pageCategories,
    pageCategoriesExact,
  };
};

export const handlePageCategoryBatchUpdateForForm = (
  items: PageCategoryWithExact[],
  config: handlePageCategoryUpdateForFormOptions,
): Record<'pageCategories' | 'pageCategoriesExact', Array<PageCategoryWithExact>> => {
  const { operation, pageCategories = [], pageCategoriesExact = [] } = config;

  if (operation === 'add') {
    const existingSourceIds = new Set([
      ...pageCategories.map(item => item.sourceId),
      ...pageCategoriesExact.map(item => item.sourceId),
    ]);

    const newItems = items.filter(item => !existingSourceIds.has(item.sourceId));

    return {
      pageCategories: [...pageCategories, ...newItems.map(item => ({ ...item, isExact: false }))],
      pageCategoriesExact,
    };
  }

  if (operation === 'remove') {
    const idsToRemove = new Set(items.map(item => item.sourceId));

    return {
      pageCategories: pageCategories.filter(item => !idsToRemove.has(item.sourceId)),
      pageCategoriesExact: pageCategoriesExact.filter(item => !idsToRemove.has(item.sourceId)),
    };
  }

  return {
    pageCategories,
    pageCategoriesExact,
  };
};

/* @REVISIT: for type fix */
type handleUnifiedPageCategoryUpdateForFormOptions = {
  operation: 'add' | 'update' | 'remove';
  categories?: Array<any>;
};

export const handleUnifiedPageCategoryUpdateForForm = (
  pageCategory: PageCategoryWithExact,
  config: handleUnifiedPageCategoryUpdateForFormOptions,
): Record<'categories', Array<PageCategoryWithExact>> => {
  const { operation, categories = [] } = config;
  const { isExact: _isExact, ...category } = pageCategory;

  if (operation === 'add') {
    return {
      categories: categories?.concat(category),
    };
  }
  if (operation === 'update') {
    return {
      categories: categories.filter(item => item.sourceId !== category.sourceId),
    };
  }
  if (operation === 'remove') {
    return {
      categories: categories?.filter(prevItem => prevItem.sourceId !== category.sourceId),
    };
  }
  return {
    categories,
  };
};

export const handleUnifiedPageCategoryBatchUpdateForForm = (
  items: PageCategoryWithExact[],
  config: handleUnifiedPageCategoryUpdateForFormOptions,
): Record<'categories', Array<PageCategoryWithExact>> => {
  const { operation, categories = [] } = config;

  if (operation === 'add') {
    const existingSourceIds = new Set([...categories.map(item => item.sourceId)]);

    const newItems = items.filter(item => !existingSourceIds.has(item.sourceId));

    return {
      categories: [...categories, ...newItems],
    };
  }

  if (operation === 'remove') {
    const idsToRemove = new Set(items.map(item => item.sourceId));

    return {
      categories: categories.filter(item => !idsToRemove.has(item.sourceId)),
    };
  }

  return {
    categories,
  };
};

export { usePageCategoryList, useUnifiedPageCategoryList };
