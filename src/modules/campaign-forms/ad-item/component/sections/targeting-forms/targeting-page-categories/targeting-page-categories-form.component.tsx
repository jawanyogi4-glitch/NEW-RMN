import { carterColors, Typography } from 'shyftlabs-dsl';
import { useEffect, useRef, useState } from 'react';
import { PageCategory } from 'types';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import TargetingFormHelperCard from '@/modules/campaign-forms/common/targeting-form-helper-card/targeting-form-helper-card.component';
import { getPageCategoryTargetingInfoContent } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
import styles from './targeting-page-categories.module.scss';
import SelectedPageCategories from './common/selected-page-categories/selected-page-categories.component';
import SubHierarchyList from './common/sub-hierarchy-list/sub-hierarchy-list.component';
import AvailablePageCategory from './common/available-page-category/available-page-category.component';

interface ITargetingPageCategoryForm {
  enableFetch?: boolean;
  isEditable?: boolean;
  showInfoFor?: 'ad-item' | 'creative';
  isAutoTargeting?: boolean;
  emptySelectionText?: string;
  selectedCategories?: Array<PageCategoryWithExact>;
  updateSelectedCategory: (category: PageCategoryWithExact, operation: 'add' | 'update' | 'remove') => void;
  updateBatchCategories: (categories: Array<PageCategoryWithExact>, operation: 'add' | 'remove') => void;
}

const TargetingPageCategoriesForm: React.FC<ITargetingPageCategoryForm> = props => {
  const {
    enableFetch = true,
    isEditable = true,
    showInfoFor,
    selectedCategories,
    isAutoTargeting,
    emptySelectionText,
    updateSelectedCategory,
    updateBatchCategories,
  } = props;
  const [hierarchy, setHierarchy] = useState<PageCategory[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const isCategoryExpanded = (category: PageCategory) => hierarchy.some(s => s.sourceId === category.sourceId);

  const handleScrollToRight = () => {
    const container = containerRef.current;
    if (!container) return;

    const isScrollable = container.scrollWidth > container.clientWidth;
    if (isScrollable) {
      container.scrollTo({
        left: container.scrollWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleExpandClick = (category: PageCategory, index: number) => {
    if (hierarchy[index]?.sourceId === category.sourceId) {
      setHierarchy(prev => prev.slice(0, index));
    } else {
      setHierarchy(prev => prev.slice(0, index).concat(category));
    }
  };

  const handleCloseAllHierarchy = () => {
    if (hierarchy.length > 0) {
      setHierarchy([]);
    }
  };

  useEffect(() => {
    handleScrollToRight();
  }, [hierarchy]);

  const infoArr = getPageCategoryTargetingInfoContent(showInfoFor);

  return (
    <div className={styles.container}>
      {infoArr.length > 0 && <TargetingFormHelperCard content={infoArr} />}
      <div className={styles.horizontal_container}>
        {isEditable && (
          <AvailablePageCategory
            enableFetch={enableFetch}
            selected={selectedCategories}
            handleExpandClick={handleExpandClick}
            isCategoryExpanded={isCategoryExpanded}
            updateSelectedCategory={updateSelectedCategory}
            handleCloseAllHierarchy={handleCloseAllHierarchy}
          />
        )}
        {hierarchy.length > 0 && (
          <div ref={containerRef} className={styles.hierarchy_container}>
            <div className={styles.header}>
              <Typography variant="body-medium" color={carterColors['text-800']}>
                Name of the Category: {hierarchy[0].name}
              </Typography>
            </div>
            <div className={styles.hierarchy_list}>
              {hierarchy.map((item, index) => (
                <SubHierarchyList
                  key={item.sourceId}
                  category={item}
                  isExpanded={isCategoryExpanded}
                  selectedCategories={selectedCategories}
                  handleBatchCategoryCheck={updateBatchCategories}
                  handleCategoryCheck={(category, checked) =>
                    updateSelectedCategory(category, checked ? 'add' : 'remove')
                  }
                  handleExpandClick={category => handleExpandClick(category, index + 1)}
                />
              ))}
            </div>
          </div>
        )}
        <div className={styles.selected_container}>
          <SelectedPageCategories
            showInfoFor={showInfoFor}
            selected={selectedCategories}
            isViewOnly={!isEditable}
            isAutoTargeting={isAutoTargeting}
            emptySelectionText={emptySelectionText}
            handleCategoryUpdate={updateSelectedCategory}
          />
        </div>
      </div>
    </div>
  );
};

export default TargetingPageCategoriesForm;
