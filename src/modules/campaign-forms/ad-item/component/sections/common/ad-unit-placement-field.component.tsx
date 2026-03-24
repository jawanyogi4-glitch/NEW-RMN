import { Button, CarterTabs, CarterTabType, Chips, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDownIcon } from '@/lib/icons';
import { AdItemUnitType } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from '../../../styles/sections/common/ad-unit-placement-field.module.scss';
import { PageAdUnitOption } from '../../../helper/ad-unit-placement-field.helper';
import { AdItemFormInput } from '../../../helper/ad-item-form-types';
import { useAdItemFormStatus } from '../../../context/ad-item-status.provider';
import PlacementSelectionField from './placement-selection-field.component';
import AdUnitSelectionField from './ad-unit-selection-field.component';
import AdUnitPlacementResult from './ad-unit-placement-result.component';

const AdUnitPlacementField = () => {
  const { values, setFieldValue, setValues } = useFormikContext<AdItemFormInput>();
  const { isPublisher } = useUser();
  const { isViewMode } = useAdItemFormStatus();
  const anchorEl = useRef<HTMLButtonElement>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('placement');
  const actualSelectedItems = useRef<Array<PageAdUnitOption>>([]);
  const [selectedItems, setSelectedItems] = useState<Array<PageAdUnitOption>>([]);

  const isDisabled = !values.adSize?.length || !values.pageType?.length || !values.platformIds?.length;

  useEffect(() => {
    const combinedItems: Array<PageAdUnitOption> = [];
    if (!!values.adSlotIds?.length) {
      values.adSlotIds.forEach(item => {
        combinedItems.push({
          id: item.id,
          type: AdItemUnitType.AdSlot,
          item,
        });
      });
    }
    if (!!values.placementIds?.length) {
      values.placementIds.forEach(item => {
        combinedItems.push({
          id: item.id,
          type: AdItemUnitType.Placement,
          item,
        });
      });
    }
    actualSelectedItems.current = combinedItems;
    setSelectedItems(combinedItems);
  }, [values.adSlotIds, values.placementIds]);

  const handleAddClick = (item: PageAdUnitOption) => {
    setSelectedItems(prev => prev.concat(item));
  };

  const baseTabs: CarterTabType[] = [
    {
      title: 'Placement',
      component: PlacementSelectionField,
      additionalData: {
        selectedItems,
        handleAddClick,
      },
    },
  ];

  const handlePlacementAdUnitRemove = (item: PageAdUnitOption) => {
    const fieldKey = item.type === AdItemUnitType.AdSlot ? 'adSlotIds' : 'placementIds';
    const fieldValue =
      (item.type === AdItemUnitType.AdSlot ? values.adSlotIds : values.placementIds)?.filter(
        data => data.id !== item.id,
      ) ?? [];
    setFieldValue(fieldKey, fieldValue);
  };

  const handleLocalRemove = (item: PageAdUnitOption) => {
    setSelectedItems(prev => prev.filter(prevItem => prevItem.id !== item.id));
  };

  const handlePopoverClose = () => {
    setSelectedItems(actualSelectedItems.current);
    setIsVisible(false);
  };

  const handlePopoverApply = () => {
    const { adSlotIds, placementIds } = selectedItems.reduce(
      (acc, curr) => {
        if (curr.type === AdItemUnitType.AdSlot) {
          acc.adSlotIds.push(curr.item);
        } else {
          acc.placementIds.push(curr.item);
        }
        return acc;
      },
      {
        adSlotIds: [] as any[],
        placementIds: [] as any[],
      },
    );
    setValues(prevValues => ({
      ...prevValues,
      adSlotIds,
      placementIds,
    }));
    setIsVisible(false);
  };

  const sortedItems = useMemo(() => {
    return [...actualSelectedItems.current].sort((a, b) => (a.item?.name.trim() || '').localeCompare(b.item?.name.trim() || ''));
  }, [actualSelectedItems.current]);

  return (
    <div className={styles.container}>
      {!isViewMode && (
        <button
          disabled={isDisabled}
          className={styles.field_container}
          data-open={isVisible}
          type="button"
          ref={anchorEl}
          onClick={() => setIsVisible(prev => !prev)}
          data-testid="aditem-adunit-dropdown"
        >
          <Typography>Select Ad Unit/Placement</Typography>
          <ChevronDownIcon />
        </button>
      )}
      {!isVisible && actualSelectedItems.current?.length > 0 && (
        <div className={styles.row_wrapper}>
          <Chips
            options={sortedItems}
            getLabel={({ item }) => <Typography trimLength={20}>{item.name}</Typography>}
            onRemove={!isViewMode ? item => handlePlacementAdUnitRemove(item) : undefined}
          />
          <Button
            className={styles.clear_button}
            label="Clear All"
            variant="text-only"
            size="small"
            onClick={() =>
              setValues(prev => ({
                ...prev,
                adSlotIds: [],
                placementIds: [],
              }))
            }
          />
        </div>
      )}
      {isVisible && (
        <div className={styles.popup_container}>
          <div className={styles.view_container}>
            <div className={styles.section}>
              <CarterTabs
                activeTab={activeTab}
                onChange={setActiveTab}
                noPadding
                tabs={
                  isPublisher
                    ? [
                        ...baseTabs,
                        {
                          title: 'Ad Unit',
                          component: AdUnitSelectionField,
                          additionalData: {
                            selectedItems,
                            handleAddClick,
                          },
                          'data-testid': 'aditem-adunit-tab',
                        },
                      ]
                    : baseTabs
                }
                variant="pill"
              />
            </div>
            <div className={styles.section}>
              <AdUnitPlacementResult selectedList={selectedItems} handleItemRemove={handleLocalRemove} />
            </div>
          </div>
          <div className={styles.action_container}>
            <Button label="Cancel" size="small" variant="secondary" onClick={handlePopoverClose} />
            <Button label="Save" size="small" onClick={handlePopoverApply} data-testid="aditem-save-button" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdUnitPlacementField;
