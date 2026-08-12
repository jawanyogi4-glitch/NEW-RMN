import { useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { defineTabs, Tabs } from 'carter-dsl';
import {
  BrandSelectionOption,
  BrandSelectionType,
  ParentCompanyOption,
} from '../../../../helper/user-brand-selection.types';
import { UserFormInput } from '../../../../helper/user-form.helper';
import ParentCompanySelection from './tabs/parent-company-selection/parent-company-selection.component';
import AdvertiserSelection from './tabs/advertiser-selection/advertiser-selection.component';
import styles from './brand-selection-panel.module.scss';

export interface IBrandSelectionPanel {
  disabled?: boolean;
  disableParentAdvertiserSelection?: boolean;
  testId?: string;
}

const BrandSelectionPanel: React.FC<IBrandSelectionPanel> = props => {
  const { disabled = false, disableParentAdvertiserSelection = false, testId = 'brand-selection-panel' } = props;
  const { values, setFieldValue } = useFormikContext<UserFormInput>();
  const selectedItems = values.selectedBrands || [];

  const getInitialTab = () => {
    if (disableParentAdvertiserSelection) return BrandSelectionType.Advertiser;
    return selectedItems.length > 0 ? selectedItems[0].type : BrandSelectionType.ParentCompany;
  };

  const [activeTab, setActiveTab] = useState<BrandSelectionType>(getInitialTab());

  const handleAddClick = (item: BrandSelectionOption) => {
    const currentSelection = [...selectedItems];

    if (currentSelection.length === 0 || currentSelection[0].type === item.type) {
      setFieldValue('selectedBrands', selectedItems.concat(item));
      return;
    }

    if (currentSelection[0].type === BrandSelectionType.ParentCompany && item.type === BrandSelectionType.Advertiser) {
      const advertisersFromParents: BrandSelectionOption[] = [];
      currentSelection.forEach(selectedItem => {
        const parentCompany = selectedItem as ParentCompanyOption;
        parentCompany.item.advertiserMappings?.forEach(mapping => {
          advertisersFromParents.push({
            id: mapping.id,
            type: BrandSelectionType.Advertiser,
            item: {
              name: mapping.name,
              status: true,
            },
          });
        });
      });

      const combined = [...advertisersFromParents, item];
      const unique = combined.filter(
        (selectionItem, index, self) => index === self.findIndex(t => t.id === selectionItem.id),
      );

      setFieldValue('selectedBrands', unique);
      return;
    }

    setFieldValue('selectedBrands', [item]);
  };

  const tabs = useMemo(
    () =>
      defineTabs([
        {
          label: 'Parent company',
          value: BrandSelectionType.ParentCompany,
          visible: !disableParentAdvertiserSelection,
          content: ParentCompanySelection,
          contentProps: {
            selectedItems,
            handleAddClick,
            disabled,
            testId: `${testId}-parent-company`,
          },
        },
        {
          label: 'Advertiser',
          value: BrandSelectionType.Advertiser,
          content: AdvertiserSelection,
          contentProps: {
            selectedItems,
            handleAddClick,
            disabled,
            testId: `${testId}-advertiser`,
          },
        },
      ]),
    [selectedItems, disabled, disableParentAdvertiserSelection, testId],
  );

  return (
    <div className={styles.container} data-testid={testId}>
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={key => setActiveTab(key as BrandSelectionType)}
        className={styles.tabs}
      />
    </div>
  );
};

export default BrandSelectionPanel;
