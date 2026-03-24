import { carterColors, Typography } from 'shyftlabs-dsl';
import { useEffect, useRef, useState } from 'react';
import { PageCategory } from 'types';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';

// eslint-disable-next-line max-len
import AvailablePageCategory from '@/modules/campaign-forms/ad-item/component/sections/targeting-forms/targeting-page-categories/common/available-page-category/available-page-category.component';
// eslint-disable-next-line max-len
import SubHierarchyList from '@/modules/campaign-forms/ad-item/component/sections/targeting-forms/targeting-page-categories/common/sub-hierarchy-list/sub-hierarchy-list.component';
// eslint-disable-next-line max-len
import SelectedPageCategories from '@/modules/campaign-forms/ad-item/component/sections/targeting-forms/targeting-page-categories/common/selected-page-categories/selected-page-categories.component';
import styles from './unified-targeting-page-categories.module.scss';

interface IUnifiedTargetingPageCategoryForm {
  isEditable?: boolean;
  isAutoTargeting?: boolean;
  emptySelectionText?: string;
  selectedCategories?: Array<PageCategoryWithExact>;
  updateSelectedCategory: (category: PageCategoryWithExact, operation: 'add' | 'update' | 'remove') => void;
  updateBatchCategories: (categories: Array<PageCategoryWithExact>, operation: 'add' | 'remove') => void;
}

const UnifiedTargetingPageCategoriesForm: React.FC<IUnifiedTargetingPageCategoryForm> = props => {
  const {
    isEditable = true,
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

  return (
    <div className={styles.container}>
      <div className={styles.horizontal_container}>
        {isEditable && (
          <AvailablePageCategory
            selected={selectedCategories}
            handleExpandClick={handleExpandClick}
            isCategoryExpanded={isCategoryExpanded}
            updateSelectedCategory={updateSelectedCategory}
            handleCloseAllHierarchy={handleCloseAllHierarchy}
            unified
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
                  unified
                />
              ))}
            </div>
          </div>
        )}
        <div className={styles.selected_container}>
          <SelectedPageCategories
            selected={selectedCategories}
            isViewOnly={!isEditable}
            isAutoTargeting={isAutoTargeting}
            emptySelectionText={emptySelectionText}
            handleCategoryUpdate={updateSelectedCategory}
            unified
          />
        </div>
      </div>
    </div>
  );
};

export default UnifiedTargetingPageCategoriesForm;
