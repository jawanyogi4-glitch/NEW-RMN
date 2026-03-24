import { PageCategory } from 'types';
import { Button, CarterCheckbox, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import {
  getBreadCrumbForPageCategory,
  usePageCategoryList,
  useUnifiedPageCategoryList,
} from '@/modules/campaign-forms/ad-item/helper/page-category-list.helper';
import { ChevronRightIcon, MinusIcon } from '@/lib/icons';
import { Breadcrumbs } from '@/lib/material-ui';
import InfiniteList from '@/components/infinite-list/infinite-list.component';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import PageCategoryService from '@/services/page-category/page-category.service';
import styles from './sub-hierarchy-list.module.scss';

interface ISubHierarchyList {
  category: PageCategory;
  selectedCategories?: PageCategoryWithExact[];
  isExpanded: (category: PageCategory) => boolean;
  handleCategoryCheck: (category: PageCategory, checked?: boolean) => void;
  handleBatchCategoryCheck: (categories: Array<PageCategoryWithExact>, operation: 'add' | 'remove') => void;
  handleExpandClick: (category: PageCategory) => void;
  unified?: boolean;
}

const SubHierarchyList: React.FC<ISubHierarchyList> = props => {
  const {
    isExpanded,
    category,
    selectedCategories = [],
    handleCategoryCheck,
    handleBatchCategoryCheck,
    handleExpandClick,
    unified = false,
  } = props;
  const pageCategoryService = useMemo(() => new PageCategoryService(), []);
  const { list, isLoading, hasNextPage, handleSearch, handleScroll, totalCount } = unified
    ? useUnifiedPageCategoryList(category)
    : usePageCategoryList(category);
  const hierarchy = getBreadCrumbForPageCategory(category.hierarchy).concat([category.name]);

  const { checked, indeterminate } = useMemo(() => {
    const selectedCount = selectedCategories.filter(item => item.parentId === category.sourceId).length;

    return {
      checked: selectedCount === totalCount,
      indeterminate: selectedCount > 0 && selectedCount < totalCount,
    };
  }, [selectedCategories, category, totalCount]);

  const handleSelectAllClick = async (checked: boolean) => {
    if (checked) {
      if (list.length < totalCount) {
        const response = await pageCategoryService.getPageCategories({
          page: 1,
          pageSize: totalCount,
          filters: {
            level: (category?.level || 0) + 1,
            parentId: category?.sourceId || undefined,
          },
        });
        const categories = (response.data?.pageCategories.content as Array<PageCategory>) ?? [];
        handleBatchCategoryCheck(categories, 'add');
      } else {
        handleBatchCategoryCheck(list, 'add');
      }
    } else {
      const selectedSubCategories = selectedCategories.filter(item => item.parentId === category.sourceId);
      handleBatchCategoryCheck(selectedSubCategories, 'remove');
    }
  };

  const checkHasSubCategory = (category: PageCategory) => {
    return category.hasSubCategory;
  };

  return (
    <div className={styles.container}>
      <div className={styles.hierarchy}>
        <Breadcrumbs className={styles.hierarchy_container} separator=">">
          {hierarchy.map((parent, index) => (
            <Typography
              key={parent}
              variant={'caption-regular'}
              color={hierarchy.length - 1 === index ? carterColors['links-blue'] : carterColors['text-500']}
            >
              {parent}
            </Typography>
          ))}
        </Breadcrumbs>
      </div>
      <SearchInput onSearch={handleSearch} placeholder="Search" />
      <div className={styles.select_all_container}>
        <div className={styles.checkbox}>
          <CarterCheckbox
            checked={checked}
            indeterminate={indeterminate}
            onChange={({ target }) => handleSelectAllClick(target.checked)}
          />
          <Typography>Select All</Typography>
        </div>
        <Typography variant="caption-regular">Total Count: {totalCount || '..'}</Typography>
      </div>
      {list.length > 0 || isLoading ? (
        <InfiniteList
          list={list}
          isLoading={isLoading}
          hasNextPage={hasNextPage}
          handleScroll={handleScroll}
          className={styles.available_list}
          renderItem={category => (
            <div key={category.sourceId} data-active={isExpanded(category)} className={styles.category_item}>
              <div className={styles.category_info}>
                <CarterCheckbox
                  checked={selectedCategories?.some(item => item.sourceId === category.sourceId)}
                  onChange={({ target }) => handleCategoryCheck(category, target.checked)}
                />
                <div className={styles.text_wrapper}>
                  <Typography>{category.name}</Typography>
                </div>
              </div>
              {checkHasSubCategory(category) && (
                <Button
                  size="small"
                  icon={isExpanded(category) ? <MinusIcon /> : <ChevronRightIcon />}
                  variant="tertiary"
                  onClick={() => handleExpandClick(category)}
                />
              )}
            </div>
          )}
        />
      ) : (
        <NoDataPlaceholder className={styles.no_min_height} title="No Categories Found" />
      )}
    </div>
  );
};

export default SubHierarchyList;
