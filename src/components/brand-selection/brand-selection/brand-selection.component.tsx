import React, { useState } from 'react';
import { CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import SelectionResult from '../../selection-field/selection-result/selection-result.component';
import {
  BrandSelectionProps,
  BrandSelectionOption,
  BrandSelectionType,
  ParentCompanyOption,
} from '../brand-selection.types';
import ParentCompanySelection from '../parent-company-selection/parent-company-selection.component';
import AdvertiserSelection from '../advertiser-selection/advertiser-selection.component';
import styles from './brand-selection.module.scss';

const BrandSelection: React.FC<BrandSelectionProps> = props => {
  const {
    selectedItems,
    onSelectionChange,
    disabled = false,
    testId = 'brand-selection',
    disableParentAdvertiserSelection = false,
  } = props;

  // Set initial tab based on edit mode or current selection
  const getInitialTab = () => {
    if (disableParentAdvertiserSelection) return BrandSelectionType.Advertiser;
    return selectedItems.length > 0 ? selectedItems[0].type : BrandSelectionType.ParentCompany;
  };

  const [activeTab, setActiveTab] = useState<BrandSelectionType>(getInitialTab());

  const handleAddClick = (item: BrandSelectionOption) => {
    const currentSelection = [...selectedItems];

    if (currentSelection.length > 0 && currentSelection[0].type !== item.type) {
      // When switching from Parent Company to Advertiser, preserve the advertisers from parent companies
      if (
        currentSelection[0].type === BrandSelectionType.ParentCompany &&
        item.type === BrandSelectionType.Advertiser
      ) {
        const existingAdvertiserIds: number[] = [];

        // Extract advertiser IDs from selected parent companies
        currentSelection.forEach(selectedItem => {
          const parentCompanyItem = selectedItem as ParentCompanyOption;
          if (parentCompanyItem.item.advertiserMappings) {
            parentCompanyItem.item.advertiserMappings.forEach(mapping => {
              existingAdvertiserIds.push(mapping.id);
            });
          }
        });

        // Create advertiser options from parent company mappings
        const advertiserOptionsFromParents: BrandSelectionOption[] = [];
        currentSelection.forEach(selectedItem => {
          const parentCompanyItem = selectedItem as ParentCompanyOption;
          if (parentCompanyItem.item.advertiserMappings) {
            parentCompanyItem.item.advertiserMappings.forEach(mapping => {
              advertiserOptionsFromParents.push({
                id: mapping.id,
                type: BrandSelectionType.Advertiser,
                item: {
                  name: mapping.name,
                  status: true,
                },
              });
            });
          }
        });

        // Combine existing advertisers from parent companies with the new advertiser
        const combinedSelection = [...advertiserOptionsFromParents, item];

        // Remove duplicates based on ID
        const uniqueSelection = combinedSelection.filter(
          (item, index, self) => index === self.findIndex(t => t.id === item.id),
        );

        onSelectionChange(uniqueSelection);
      } else {
        // For other type switches, reset selection
        onSelectionChange([item]);
      }
    } else {
      // Add to current selection if same type or no selection
      onSelectionChange(selectedItems.concat(item));
    }
  };

  const handleItemRemove = (item: BrandSelectionOption) => {
    onSelectionChange(selectedItems.filter(prevItem => prevItem.id !== item.id));
  };

  const tabs: CarterTabType[] = [
    // Only show Parent Company tab if not in edit mode
    ...(!disableParentAdvertiserSelection
      ? [
          {
            title: 'Parent Company',
            tabKey: BrandSelectionType.ParentCompany,
            component: ParentCompanySelection,
            additionalData: {
              selectedItems,
              handleAddClick,
            },
            'data-testid': `${testId}-parent-company-tab`,
          },
        ]
      : []),
    {
      title: 'Advertiser',
      tabKey: BrandSelectionType.Advertiser,
      component: AdvertiserSelection,
      additionalData: {
        selectedItems,
        handleAddClick,
      },
      'data-testid': `${testId}-advertiser-tab`,
    },
  ];

  // Determine current selection type
  const currentSelectionType = selectedItems.length > 0 ? selectedItems[0].type : null;

  const groupings = [
    {
      key: BrandSelectionType.ParentCompany,
      label: 'Parent Company',
      filter: (item: BrandSelectionOption) => item.type === BrandSelectionType.ParentCompany,
    },
    {
      key: BrandSelectionType.Advertiser,
      label: 'Advertiser',
      filter: (item: BrandSelectionOption) => item.type === BrandSelectionType.Advertiser,
    },
  ];

  return (
    <div className={styles.container}>
      {/* Always show the selection interface when not disabled */}
      {!disabled && (
        <div className={styles.selection_container}>
          <div className={styles.view_container}>
            <div className={styles.section}>
              <CarterTabs
                activeTab={activeTab}
                onChange={key => setActiveTab(key as BrandSelectionType)}
                noPadding
                tabs={tabs}
                variant="pill"
              />
            </div>
            <div className={styles.section}>
              <SelectionResult
                selectedList={selectedItems}
                handleItemRemove={handleItemRemove}
                groupings={groupings}
                showSelectedCount
                resultHeader={
                  disableParentAdvertiserSelection || currentSelectionType === BrandSelectionType.Advertiser
                    ? 'Advertiser'
                    : 'Parent Company'
                }
                showGroupLabel={false}
                noDataMessage={{
                  title: 'No Brand Selected',
                  description: disableParentAdvertiserSelection
                    ? 'Select Advertiser from the list on the left'
                    : 'Select Parent Company or Advertiser from the list on the left',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Show read-only view when disabled */}
      {disabled && selectedItems.length > 0 && (
        <div className={styles.readonly_container}>
          <Typography variant="body-medium">Selected Brands:</Typography>
          <div className={styles.readonly_chips}>
            {selectedItems.map((item, index) => (
              <div key={`${item.id}-${index}`} className={styles.readonly_chip}>
                <Typography trimLength={20}>{item.item.name}</Typography>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BrandSelection;
