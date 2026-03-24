import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { PageCategory } from 'types';
import { Button, carterColors, CarterSwitch, SearchInput, Typography } from 'shyftlabs-dsl';
import { ArrowLeftIcon, ArrowRightIcon, PlusIcon, SearchIcon, Trash2Icon } from '@/lib/icons';
import { Breadcrumbs, CircularProgress, Skeleton } from '@/lib/material-ui';
import PageCategoryService from '@/services/page-category/page-category.service';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { LabelToolTip } from '@/components/tooltip';
import AutoTargetingLockTooltip from '@/modules/campaign-forms/creative/components/common/auto-targeting-lock-tooltip.component';
import styles from '../../../styles/sections/common/targeting-page-category-form.module.scss';
import { PageCategoryWithExact } from '../../../helper/ad-unit-placement-field.helper';

interface ITargetingPageCategoryForm {
  isViewOnly?: boolean;
  isAutoTargeting?: boolean;
  emptySelectionText?: string;
  hideExact?: boolean;
  selectedCategories?: Array<PageCategoryWithExact>;
  updateSelectedCategory: (category: PageCategoryWithExact, operation: 'add' | 'update' | 'remove') => void;
}

type THierarchy = {
  name: string;
  level: number;
  sourceId: number;
};

type TCategoryItem = {
  item: PageCategory;
  showHierarchy?: boolean;
  showForwardButton?: boolean;
  showBackwardButton?: boolean;
  onClick?: () => void;
  onBackClick?: () => void;
};

const LoaderView = () => {
  const loadingData = new Array(5).fill('');
  return (
    <>
      {loadingData.map((_, index) => (
        <div key={index} className={styles.loader_view}>
          <Skeleton width={'80%'} height={30} variant="rectangular" />
          <Skeleton width={'8%'} height={30} variant="rectangular" />
        </div>
      ))}
    </>
  );
};

export const PageCategoryItem: React.FC<TCategoryItem> = (props: TCategoryItem) => {
  const {
    item,
    showHierarchy = false,
    showBackwardButton = false,
    showForwardButton = false,
    onClick,
    onBackClick,
  } = props;
  const { name, hierarchy } = item;
  const generatedHierarchy = ([...hierarchy, { name: 'All', level: 0 }] as THierarchy[])
    .sort((a, b) => a.level - b.level)
    .filter(parent => parent.name);
  const displayHierarchy = generatedHierarchy.length > 1 && showHierarchy;
  return (
    <div className={styles.page_category_item}>
      {showBackwardButton && onBackClick && (
        <ArrowLeftIcon className={styles.back_icon} color={carterColors['grey-700']} size={18} onClick={onBackClick} />
      )}
      <div className={styles.item_wrapper}>
        <button className={styles.category_label} onClick={onClick} type="button">
          <Typography trimLength={30} fontWeight="Medium">
            {name}
          </Typography>
          {showForwardButton && onClick && <ArrowRightIcon size={18} color={carterColors['grey-700']} />}
        </button>
        {displayHierarchy && (
          <Breadcrumbs className={styles.hierarchy_container} separator=">">
            {generatedHierarchy.map((parent: THierarchy, index: number) => (
              <LabelToolTip
                label={parent.name}
                key={parent.sourceId}
                labelClassName={index === generatedHierarchy.length - 1 ? styles.lastItem : styles.defaultItem}
              />
            ))}
          </Breadcrumbs>
        )}
      </div>
    </div>
  );
};

const TargetingPageCategoryForm: React.FC<ITargetingPageCategoryForm> = props => {
  const {
    isViewOnly,
    selectedCategories = [],
    hideExact = false,
    isAutoTargeting,
    emptySelectionText,
    updateSelectedCategory,
  } = props;
  const tableRef = useRef<HTMLTableSectionElement>(null);
  const [activePage, setActivePage] = useState<number>(1);
  const [availableCategories, setAvailableCategories] = useState<PageCategory[]>([]);
  const [hierarchy, setHierarchy] = useState<Partial<PageCategory>[]>([{ level: 1, sourceId: undefined }]);

  const pageCategoryService = useMemo(() => new PageCategoryService(), []);
  const [categorySearch, setCategorySearch] = useState<string>('');

  const isNestedView = hierarchy.length > 1;
  const lastHierarchyItem = hierarchy[hierarchy.length - 1];

  const {
    data: pageCategoryData,
    isLoading,
    isValidating,
  } = useSWR(
    { key: 'page-categories', categorySearch, lastHierarchyItem, activePage, setAvailableCategories },
    payload =>
      pageCategoryService.getPageCategories(
        {
          page: payload.activePage,
          pageSize: 15,
          filters: {
            ...(payload.categorySearch && {
              search: payload.categorySearch,
            }),
            ...(payload.lastHierarchyItem.sourceId && {
              parentId: payload.lastHierarchyItem.sourceId,
            }),
            ...(Number(payload.lastHierarchyItem.level) > 1 && {
              level: payload.lastHierarchyItem.level,
            }),
          },
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        const categoryList: any[] = response?.data?.pageCategories?.content ?? [];
        if (activePage !== 1) {
          setAvailableCategories(prev => unionBy(prev, categoryList, 'id'));
        } else {
          setAvailableCategories(categoryList);
        }
      },
    },
  );

  const onScrollLocal = () => {
    if (tableRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = tableRef.current;
      if (scrollTop + clientHeight === scrollHeight) {
        const totalContent = Number(pageCategoryData?.data?.pageCategories.totalCount);
        if (!isLoading && availableCategories.length < totalContent) {
          setActivePage(prev => prev + 1);
        }
      }
    }
  };

  const handleCategoryClick = (item: PageCategory) => {
    setActivePage(1);
    setAvailableCategories([]);
    const nextItem = item.hierarchy?.length
      ? item.hierarchy.concat({ ...item, level: item.hierarchy.length + 1 })
      : [{ ...item, level: hierarchy.length + 1 }];
    setCategorySearch('');
    setHierarchy(prev => unionBy(prev, nextItem, 'sourceId'));
  };

  const handleCategoryBack = () => {
    setActivePage(1);
    setAvailableCategories([]);
    setCategorySearch('');
    setHierarchy(prev => prev.slice(0, -1));
  };

  const isLoadingCategoryData = isLoading || isValidating;

  return (
    <div className={styles.category_container}>
      {!isViewOnly && (
        <div className={styles.category_left_section}>
          <div className={styles.header_container}>
            <Typography fontWeight="Medium">Name of the Category</Typography>
            <Typography fontWeight="Medium">Add</Typography>
          </div>
          <div className={styles.body_container}>
            <div className={styles.search_container}>
              <SearchInput
                placeholder="Search"
                initialValue={categorySearch}
                iconProps={{
                  icon: <SearchIcon size="16" />,
                  position: 'right',
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.stopPropagation?.();
                    event.preventDefault?.();
                  }
                }}
                onSearch={search => {
                  setActivePage(1);
                  setAvailableCategories([]);
                  setCategorySearch(search);
                }}
              />
            </div>
            {isNestedView && (
              <div className={styles.row_item}>
                <PageCategoryItem
                  item={{ ...lastHierarchyItem, hierarchy } as PageCategory}
                  showHierarchy
                  showBackwardButton
                  onBackClick={() => handleCategoryBack()}
                />
                <Button
                  type="button"
                  variant="tertiary"
                  icon={<PlusIcon />}
                  size="small"
                  disabled={selectedCategories.findIndex(category => category.id === lastHierarchyItem.id) !== -1}
                  onClick={() => updateSelectedCategory(lastHierarchyItem as PageCategory, 'add')}
                />
              </div>
            )}
            {isLoadingCategoryData && !availableCategories.length && <LoaderView />}
            {!isLoadingCategoryData && !availableCategories?.length && (
              <NoDataPlaceholder description={'No Page Category Data Found'} />
            )}
            <div className={styles.list_container} ref={tableRef} onScroll={onScrollLocal}>
              {availableCategories?.map(item => (
                <div className={styles.row_item} data-nested={isNestedView} key={item?.id}>
                  <PageCategoryItem
                    item={item}
                    showHierarchy={!!categorySearch && hierarchy.length <= 1}
                    showForwardButton={!categorySearch}
                    onClick={() => handleCategoryClick(item)}
                  />
                  <Button
                    type="button"
                    variant="tertiary"
                    icon={<PlusIcon />}
                    size="small"
                    disabled={selectedCategories.findIndex(category => category.id === item.id) !== -1}
                    onClick={() => updateSelectedCategory(item, 'add')}
                  />
                </div>
              ))}
            </div>
            {isLoadingCategoryData && availableCategories.length > 0 && (
              <div className={styles.pagination_loader}>
                <CircularProgress size={20} />
              </div>
            )}
          </div>
        </div>
      )}
      <div className={styles.category_right_section} data-scaled={isViewOnly}>
        <div className={styles.workaround_container}>
          <div className={styles.header_container}>
            <div className={styles.first_column}>
              <Typography fontWeight="Medium">Name</Typography>
            </div>
            {!hideExact && (
              <div className={styles.second_column}>
                <Typography fontWeight="Medium">Targeting Page Category</Typography>
              </div>
            )}
            {!isViewOnly && <Typography fontWeight="Medium">Remove</Typography>}
          </div>
          <div className={styles.body_container}>
            {selectedCategories.length > 0 ? (
              selectedCategories.map(item => (
                <div key={item.sourceId} className={styles.row_wrapper} data-generated={item.isGenerated}>
                  <div className={styles.first_column}>
                    <PageCategoryItem
                      item={{
                        ...item,
                        hierarchy:
                          item.hierarchy?.length > 0
                            ? item.hierarchy
                            : [
                                {
                                  level: 1,
                                  name: item.name,
                                },
                              ],
                      }}
                      showHierarchy
                    />
                  </div>
                  {!hideExact && (
                    <AutoTargetingLockTooltip showTooltip={isAutoTargeting}>
                      <div className={styles.second_column}>
                        <CarterSwitch
                          checked={item.isExact}
                          filled={false}
                          disabled={isViewOnly}
                          id={item.sourceId}
                          variant="DEFAULT"
                          onChange={() => updateSelectedCategory(item, 'update')}
                        />
                      </div>
                    </AutoTargetingLockTooltip>
                  )}
                  {!isViewOnly && (
                    <div className={styles.delete_icon}>
                      <Trash2Icon size={20} onClick={() => updateSelectedCategory(item, 'remove')} />
                    </div>
                  )}
                </div>
              ))
            ) : (
              <NoDataPlaceholder
                className={styles.no_data}
                description={
                  emptySelectionText ??
                  (isViewOnly
                    ? 'No Page Category Selected for this Ad Item'
                    : 'Select Page Category for this Ad Item through the list on the left')
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TargetingPageCategoryForm;
