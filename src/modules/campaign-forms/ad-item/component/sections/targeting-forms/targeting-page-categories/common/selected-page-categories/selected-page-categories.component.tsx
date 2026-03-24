import { carterColors, CarterSwitch, Tooltip, Typography } from 'shyftlabs-dsl';
import { Breadcrumbs } from '@/lib/material-ui';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import {
  getBreadCrumbForPageCategory,
  groupPageCategoriesByHierarchy,
} from '@/modules/campaign-forms/ad-item/helper/page-category-list.helper';
import { InfoIcon, Trash2Icon } from '@/lib/icons';
import { getToggleInfo } from '@/common/helpers';
import { ShowInfoFor } from '@/types/campaign';
import styles from './selected-page-categories.module.scss';

interface ISelectedPageCategories {
  isAutoTargeting?: boolean;
  emptySelectionText?: string;
  isViewOnly?: boolean;
  selected?: PageCategoryWithExact[];
  handleCategoryUpdate: (category: PageCategoryWithExact, type: 'add' | 'update' | 'remove') => void;
  unified?: boolean;
  showInfoFor?: ShowInfoFor;
}

const SelectedPageCategories: React.FC<ISelectedPageCategories> = props => {
  const {
    showInfoFor = 'ad-item',
    selected = [],
    isViewOnly,
    emptySelectionText = '',
    handleCategoryUpdate,
    unified,
  } = props;
  const grouped = groupPageCategoriesByHierarchy(selected);
  const { toggleOnText, toggleOffText } = getToggleInfo(showInfoFor);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography>Category</Typography>
        <div className={styles.match_type}>
          <Typography>Match Type</Typography>
          <Tooltip
            title={
              <div>
                <Typography color={carterColors['brand-600']}>
                  <strong>Toggle On:</strong> {toggleOnText}
                </Typography>
                <Typography color={carterColors['brand-600']}>
                  <strong>Toggle Off:</strong> {toggleOffText}
                </Typography>
              </div>
            }
          >
            <InfoIcon size={16} />
          </Tooltip>
        </div>
      </div>
      <div className={styles.body_container}>
        {selected.length > 0 ? (
          <div className={styles.category_list}>
            {grouped.map(item => (
              <div key={JSON.stringify(item.hierarchy)}>
                <Breadcrumbs className={styles.hierarchy_list} separator=">">
                  {getBreadCrumbForPageCategory(item.hierarchy).map(h => (
                    <Typography key={h}>{h}</Typography>
                  ))}
                </Breadcrumbs>
                <div className={styles.cat_list}>
                  {item.categories.map(category => (
                    <div key={category.sourceId} className={styles.item}>
                      <Typography
                        variant="body-medium"
                        color={category.isGenerated ? carterColors['indigo-700'] : carterColors['text-900']}
                      >
                        {category.name}
                      </Typography>
                      <div className={styles.row}>
                        {!unified && (
                          <CarterSwitch
                            color={category.isGenerated ? carterColors['indigo-700'] : carterColors['brand-600']}
                            id={category.sourceId}
                            checked={category.isExact}
                            disabled={isViewOnly}
                            onChange={() => handleCategoryUpdate(category, 'update')}
                          />
                        )}
                        {!isViewOnly && (
                          <Trash2Icon
                            className={styles.remove_icon}
                            color={carterColors['red-500']}
                            onClick={() => handleCategoryUpdate(category, 'remove')}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <NoDataPlaceholder
            className={styles.no_data}
            title="No Category Selected"
            description={emptySelectionText ?? 'Selected categories will be displayed here'}
          />
        )}
      </div>
    </div>
  );
};

export default SelectedPageCategories;
