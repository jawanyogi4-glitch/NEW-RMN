import { Button, CarterCheckbox, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { PageCategory } from 'types';
import { Breadcrumbs, CircularProgress } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { ChevronRightIcon, MinusIcon } from '@/lib/icons';
import {
  getBreadCrumbForPageCategory,
  usePageCategoryList,
  useUnifiedPageCategoryList,
} from '@/modules/campaign-forms/ad-item/helper/page-category-list.helper';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import styles from './available-page-category.module.scss';

interface IAvailablePageCategory {
  isCategoryExpanded: (category: PageCategory) => boolean;
  handleExpandClick: (category: PageCategory, level: number) => void;
  updateSelectedCategory: (category: PageCategory, type: 'add' | 'remove') => void;
  handleCloseAllHierarchy: () => void;
  selected?: PageCategoryWithExact[];
  unified?: boolean;
  enableFetch?: boolean;
}

interface ICategoryList extends Omit<IAvailablePageCategory, 'handleCloseAllHierarchy'> {
  isLoading?: boolean;
  isSearchList?: boolean;
  list: Array<PageCategory>;
  hasNextPage?: boolean;
  handleScroll?: () => void;
}

const CategoryList: React.FC<ICategoryList> = props => {
  const {
    isSearchList,
    isLoading,
    hasNextPage = false,
    list = [],
    selected = [],
    isCategoryExpanded,
    updateSelectedCategory,
    handleExpandClick,
    handleScroll,
  } = props;

  if (!list.length) {
    if (isLoading) {
      return (
        <div className={styles.loader_container}>
          <CircularProgress size="24px" />
        </div>
      );
    }
    if (!isLoading) {
      return <NoDataPlaceholder title="No Categories Found" className={styles.empty_container} />;
    }
  }

  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      if (!isLoading && hasNextPage && handleScroll) {
        handleScroll();
      }
    }
  };

  const checkForSubcategory = (category: PageCategory) => {
    return category.hasSubCategory;
  };

  return (
    <div className={styles.list_container} onScroll={onScroll}>
      {list.map(category => {
        const isExpanded = isCategoryExpanded(category);
        const hierarchyList = getBreadCrumbForPageCategory(category.hierarchy);
        return (
          <div key={category.sourceId} data-active={isExpanded} className={styles.category_item}>
            <div className={styles.category_info} data-search={isSearchList}>
              <CarterCheckbox
                checked={selected.some(item => item.sourceId === category.sourceId)}
                onChange={({ target }) => updateSelectedCategory(category, target.checked ? 'add' : 'remove')}
              />
              <div>
                <Typography>{category.name}</Typography>
                {isSearchList && (
                  <Breadcrumbs className={styles.hierarchy_container} separator=">">
                    {hierarchyList.map((parent, index) => (
                      <Typography
                        key={parent}
                        variant={'caption-regular'}
                        color={
                          hierarchyList.length - 1 === index ? carterColors['links-blue'] : carterColors['text-500']
                        }
                      >
                        {parent}
                      </Typography>
                    ))}
                  </Breadcrumbs>
                )}
              </div>
            </div>
            {checkForSubcategory(category) && (
              <Button
                size="small"
                icon={isExpanded ? <MinusIcon /> : <ChevronRightIcon />}
                variant="tertiary"
                onClick={() => handleExpandClick(category, 0)}
              />
            )}
          </div>
        );
      })}
      {isLoading && (
        <div className={styles.loader_container}>
          <CircularProgress size="20px" />
        </div>
      )}
    </div>
  );
};

const AvailablePageCategory: React.FC<IAvailablePageCategory> = props => {
  const {
    selected = [],
    isCategoryExpanded,
    handleExpandClick,
    updateSelectedCategory,
    handleCloseAllHierarchy,
    unified = false,
    enableFetch = true,
  } = props;

  const { list, isLoading, hasNextPage, isSearchList, handleSearch, handleScroll } = unified
    ? useUnifiedPageCategoryList()
    : usePageCategoryList(undefined, enableFetch);

  return (
    <div className={styles.container}>
      <SearchInput
        onSearch={search => {
          handleCloseAllHierarchy();
          handleSearch(search, true);
        }}
        placeholder="Search Category"
        data-testid="aditem-category-search-input"
      />
      <div className={styles.available_list}>
        <CategoryList
          isLoading={isLoading}
          list={list}
          handleExpandClick={handleExpandClick}
          isCategoryExpanded={isCategoryExpanded}
          updateSelectedCategory={updateSelectedCategory}
          isSearchList={isSearchList}
          selected={selected}
          hasNextPage={hasNextPage}
          handleScroll={handleScroll}
          unified={unified}
        />
      </div>
    </div>
  );
};

export default AvailablePageCategory;
