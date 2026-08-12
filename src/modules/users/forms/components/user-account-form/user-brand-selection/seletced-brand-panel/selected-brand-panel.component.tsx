import { useMemo } from 'react';
import { useFormikContext } from 'formik';
import { defineTabs, Tabs, Typography, carterColors } from 'carter-dsl';
import { Trash2Icon } from '@/lib/icons';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { BrandSelectionOption, BrandSelectionType } from '../../../../helper/user-brand-selection.types';
import { UserFormInput } from '../../../../helper/user-form.helper';
import styles from './selected-brand-panel.module.scss';

interface ISelectedBrandList {
  selectedItems: BrandSelectionOption[];
  onRemove: (item: BrandSelectionOption) => void;
  disabled?: boolean;
  emptyDescription: string;
  testId?: string;
}

const SelectedBrandList: React.FC<ISelectedBrandList> = ({
  selectedItems,
  onRemove,
  disabled = false,
  emptyDescription,
  testId = 'selected-brand-list',
}) => {
  if (selectedItems.length === 0) {
    return (
      <div className={styles.empty_state}>
        <NoDataPlaceholder
          animated
          title="No Brand Selected"
          description={emptyDescription}
          className={styles.no_data}
        />
      </div>
    );
  }

  return (
    <div className={styles.list} data-testid={testId}>
      {selectedItems.map((item, index) => (
        <div key={`${item.id}-${index}`} className={styles.list_item} data-testid={`${testId}-item-${item.id}`}>
          <Typography variant="body-medium" length={30} color={carterColors['text-secondary']}>
            {item.item.name}
          </Typography>
          {!disabled && (
            <Trash2Icon
              size={24}
              color={carterColors['red-500']}
              className={styles.remove_icon}
              onClick={() => onRemove(item)}
              data-testid={`${testId}-remove-${item.id}`}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export interface ISelectedBrandPanel {
  disabled?: boolean;
  disableParentAdvertiserSelection?: boolean;
  testId?: string;
}

const getActiveTab = (
  selectedItems: BrandSelectionOption[],
  disableParentAdvertiserSelection: boolean,
): BrandSelectionType => {
  if (selectedItems.length > 0) return selectedItems[0].type;
  if (disableParentAdvertiserSelection) return BrandSelectionType.Advertiser;
  return BrandSelectionType.ParentCompany;
};

const SelectedBrandPanel: React.FC<ISelectedBrandPanel> = props => {
  const { disabled = false, disableParentAdvertiserSelection = false, testId = 'selected-brand-panel' } = props;
  const { values, setFieldValue } = useFormikContext<UserFormInput>();
  const selectedItems = values.selectedBrands || [];
  const activeTab = getActiveTab(selectedItems, disableParentAdvertiserSelection);

  const emptyDescription = disableParentAdvertiserSelection
    ? 'Select Advertiser from the list on the left'
    : 'Select Parent Company or Advertiser from the list on the left';

  const handleItemRemove = (item: BrandSelectionOption) => {
    setFieldValue(
      'selectedBrands',
      selectedItems.filter(selected => selected.id !== item.id),
    );
  };

  const listContentProps = {
    selectedItems,
    onRemove: handleItemRemove,
    disabled,
    emptyDescription,
    testId: `${testId}-list`,
  };

  const tabs = useMemo(
    () =>
      defineTabs([
        {
          label: 'Parent company',
          value: BrandSelectionType.ParentCompany,
          visible: activeTab === BrandSelectionType.ParentCompany,
          content: SelectedBrandList,
          contentProps: listContentProps,
        },
        {
          label: 'Advertiser',
          value: BrandSelectionType.Advertiser,
          visible: activeTab === BrandSelectionType.Advertiser,
          content: SelectedBrandList,
          contentProps: listContentProps,
        },
      ]),
    [activeTab, selectedItems, disabled, emptyDescription, testId],
  );

  return (
    <div className={styles.container} data-testid={testId}>
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        className={styles.tabs}
        contentClassName={styles.tabs_content}
        actions={
          <Typography variant="body-strong" color={carterColors['neutral-500']}>
            Selected: {selectedItems.length}
          </Typography>
        }
      />
    </div>
  );
};

export default SelectedBrandPanel;
