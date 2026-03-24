import React, { useMemo, useCallback } from 'react';
import { Button, CarterCheckbox, SearchInput, Typography } from 'shyftlabs-dsl';
import { ChevronRightIcon } from '@/lib/icons';
import { Breadcrumbs } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { HierarchyLevel } from '../unified-placement-form/unified-placement-form.helpers';
import styles from './sub-hierarchy-placements.module.scss';

/**
 * Formats item name with dimensions if available
 * E.g., "Feed Image (1080x1080) (1200x628)"
 */
const formatItemNameWithSizes = (item: any, itemName: string): string => {
  // Only add dimensions for actual placements (items with placementId)
  if (!item.placementId) {
    return itemName;
  }

  // Handle both dimensions (string) and sizes (array) properties
  let dimensionsStr = '';

  if (item.dimensions) {
    // dimensions is a comma-separated string like "1080x1080, 1200x628"
    dimensionsStr = item.dimensions;
  } else if (Array.isArray(item.sizes) && item.sizes.length > 0) {
    // sizes is an array like ["1080x1080", "1200x628"]
    dimensionsStr = item.sizes.filter(Boolean).join(', ');
  }

  if (!dimensionsStr) {
    return itemName;
  }

  const sizes = dimensionsStr
    .split(',')
    .map((size: string) => size.trim())
    .filter(Boolean)
    .map((size: string) => `(${size})`)
    .join(' ');

  return sizes ? `${itemName} ${sizes}` : itemName;
};

interface ISubHierarchyPlacements {
  hierarchyLevel: HierarchyLevel;
  selectedPlacements: PlacementWithSelected[];
  handlePlacementCheck: (placement: PlacementWithSelected, checked?: boolean) => void;
  handleBatchPlacementCheck: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
  handleExpandClick: (level: HierarchyLevel) => void;
  parentContext?: {
    channelName?: string;
    campaignObjectiveName?: string;
    adTypeName?: string;
  };
}

const SubHierarchyPlacements: React.FC<ISubHierarchyPlacements> = ({
  hierarchyLevel,
  selectedPlacements,
  handleBatchPlacementCheck,
  handleExpandClick,
  parentContext = {},
}) => {
  const { type, name, data } = hierarchyLevel;
  const { channelName, campaignObjectiveName, adTypeName } = parentContext;
  const [searchQuery, setSearchQuery] = React.useState('');

  // Utility to flatten placements (supports both legacy .data and new .nodes from getUnifiedAdSlotsAdvanced)
  const flattenPlacements = useCallback(
    (items: any[], context: Partial<PlacementWithSelected> = {}): PlacementWithSelected[] => {
      const placements: PlacementWithSelected[] = [];
      items.forEach(item => {
        if (item.placementId && item.placementName) {
          const aspectRatio =
            item.aspectRatio ?? (Array.isArray(item.aspectRatios) ? item.aspectRatios?.filter(Boolean)[0] : undefined);
          const dimensions =
            item.dimensions ?? (Array.isArray(item.sizes) ? item.sizes?.filter(Boolean).join(', ') : undefined);
          placements.push({
            ...item,
            channelName: context.channelName || (type === 'channel' ? name : channelName),
            campaignObjectiveName:
              context.campaignObjectiveName || (type === 'campaignObjective' ? name : campaignObjectiveName),
            adTypeName: context.adTypeName || (type === 'adType' ? name : adTypeName),
            aspectRatio: aspectRatio ? String(aspectRatio) : undefined,
            dimensions,
          });
        } else {
          const children = item.nodes ?? item.data;
          if (Array.isArray(children) && children.length > 0) {
            const newContext = {
              ...context,
              campaignObjectiveName: item.campaignObjectiveName || context.campaignObjectiveName,
              adTypeName: item.adTypeName || context.adTypeName,
            };
            placements.push(...flattenPlacements(children, newContext));
          }
        }
      });
      return placements;
    },
    [type, name, channelName, campaignObjectiveName, adTypeName],
  );

  const currentLevelItems = useMemo(() => data.nodes || data.data || [], [data]);
  const allPlacementsInLevel = useMemo(
    () => flattenPlacements(currentLevelItems),
    [currentLevelItems, flattenPlacements],
  );

  const filteredItems = useMemo(() => {
    if (!searchQuery) return currentLevelItems;
    return currentLevelItems.filter((item: Record<string, unknown>) =>
      Object.values(item)
        .filter((val: unknown): val is string => typeof val === 'string')
        .some((val: string) => val.toLowerCase().includes(searchQuery.toLowerCase())),
    );
  }, [currentLevelItems, searchQuery]);

  const { checked, indeterminate } = useMemo(() => {
    const targetPlacements = type === 'adType' ? allPlacementsInLevel : allPlacementsInLevel;
    const selectedCount = targetPlacements.filter((p: any) =>
      selectedPlacements.some(s => s.placementId === p.placementId),
    ).length;
    return {
      checked: selectedCount === targetPlacements.length && targetPlacements.length > 0,
      indeterminate: selectedCount > 0 && selectedCount < targetPlacements.length,
    };
  }, [selectedPlacements, currentLevelItems, allPlacementsInLevel, type]);

  const handleBatchSelection = (placements: PlacementWithSelected[], checked: boolean) => {
    const target = checked
      ? placements.filter(p => !selectedPlacements.some(s => s.placementId === p.placementId))
      : placements.filter(p => selectedPlacements.some(s => s.placementId === p.placementId));
    if (target.length > 0) handleBatchPlacementCheck(target, checked ? 'add' : 'remove');
  };

  const getItemSelectionState = useCallback(
    (item: any) => {
      if (item.placementId && item.placementName) {
        return {
          checked: selectedPlacements.some(s => s.placementId === item.placementId),
          indeterminate: false,
        };
      }
      const childPlacements = flattenPlacements([item]);
      const selectedChildCount = childPlacements.filter((p: PlacementWithSelected) =>
        selectedPlacements.some(s => s.placementId === p.placementId),
      ).length;
      return {
        checked: selectedChildCount === childPlacements.length && childPlacements.length > 0,
        indeterminate: selectedChildCount > 0 && selectedChildCount < childPlacements.length,
      };
    },
    [type, selectedPlacements, flattenPlacements],
  );

  const hasSubItems = (item: any) =>
    !item.placementId && ((item.nodes && item.nodes.length > 0) || (item.data && item.data.length > 0));

  const getNextHierarchyLevel = (item: any): HierarchyLevel => {
    const hierarchyMap: Record<HierarchyLevel['type'], { nextType: HierarchyLevel['type']; nameKey: string }> = {
      channel: { nextType: 'campaignObjective', nameKey: 'campaignObjectiveName' },
      campaignObjective: { nextType: 'adType', nameKey: 'adTypeName' },
      adType: { nextType: 'adType', nameKey: 'adTypeName' },
    };
    const { nextType, nameKey } = hierarchyMap[type];
    const itemName = item[nameKey] ?? item.adTypeName ?? item.deviceTypeName ?? name;
    return { type: nextType, name: itemName, data: item };
  };

  const buildHierarchyPath = () => {
    const fullPath: string[] = [];
    if (channelName) fullPath.push(channelName);
    if (campaignObjectiveName) fullPath.push(campaignObjectiveName);
    if (adTypeName) fullPath.push(adTypeName);

    // Add current level if it's not already included
    if (!fullPath.includes(name)) {
      fullPath.push(name);
    }

    // Determine current level index
    let currentLevelIndex = 0;
    if (type === 'channel') currentLevelIndex = 0;
    else if (type === 'campaignObjective') currentLevelIndex = 1;
    else if (type === 'adType') currentLevelIndex = 2;

    // Return path up to current level
    return fullPath.slice(0, currentLevelIndex + 1);
  };

  return (
    <div className={styles.container}>
      <div className={styles.hierarchy}>
        <Breadcrumbs className={styles.hierarchy_container} separator=">">
          {buildHierarchyPath().map((pathItem, index) => (
            <Typography key={index} variant="caption-regular" color="blue">
              {pathItem}
            </Typography>
          ))}
        </Breadcrumbs>
      </div>
      <SearchInput onSearch={setSearchQuery} placeholder="Search" />
      <div className={styles.select_all_container}>
        <div className={styles.checkbox}>
          <CarterCheckbox
            checked={checked}
            indeterminate={indeterminate}
            onChange={({ target }) => handleBatchSelection(allPlacementsInLevel, target.checked)}
          />
          <Typography>Select All</Typography>
        </div>
        <Typography variant="caption-regular">Total Count: {filteredItems?.length}</Typography>
      </div>
      {filteredItems.length > 0 ? (
        <div className={styles.available_list}>
          {filteredItems.map((item: Record<string, any>) => {
            const itemName: string =
              item.placementName ||
              item.adTypeName ||
              item.deviceTypeName ||
              item.campaignObjectiveName ||
              item.channelName ||
              `Item ${item.placementId || 'unknown'}`;
            const {
              checked: itemChecked,
              indeterminate: itemIndeterminate,
            }: { checked: boolean; indeterminate: boolean } = getItemSelectionState(item);

            return (
              <div key={item.placementId || itemName} data-active={false} className={styles.category_item}>
                <div className={styles.category_info}>
                  <CarterCheckbox
                    checked={itemChecked}
                    indeterminate={itemIndeterminate}
                    onChange={({ target }: React.ChangeEvent<HTMLInputElement>) =>
                      handleBatchSelection(flattenPlacements([item]), target.checked)
                    }
                  />
                  <div className={styles.text_wrapper}>
                    <Typography>{formatItemNameWithSizes(item, itemName)}</Typography>
                  </div>
                </div>
                {hasSubItems(item) && (
                  <Button
                    size="small"
                    icon={<ChevronRightIcon />}
                    variant="tertiary"
                    onClick={() => handleExpandClick(getNextHierarchyLevel(item))}
                  />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <NoDataPlaceholder className={styles.no_min_height} title="No Placements Found" />
      )}
    </div>
  );
};

export default SubHierarchyPlacements;
