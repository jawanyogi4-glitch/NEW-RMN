import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';

type handleUnifiedPageCategoryUpdateForFormOptions = {
  operation: 'add' | 'update' | 'remove';
  categories?: Array<PageCategoryWithExact>;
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
