import React, { useMemo, useCallback } from 'react';
import { Button, CarterCheckbox, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { ChevronLeftIcon, ChevronRightIcon } from '@/lib/icons';
import { Breadcrumbs } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import PreviewOverflowLabelList from '@/components/preview-overflow-label-list/preview-overflow-label-list.component';
import { PlacementWithSelected } from '../../../../../../../helper/placement.types';
import { HierarchyLevel } from '../../../../../../../helper/unified-placement-form.helpers';
import {
  buildAdExchangeHierarchyLevel,
  buildPlacementWithExchanges,
  getAdExchangeFromPlacement,
  getPlacementAspectRatio,
  getPlacementDimensions,
  getPlacementPreviewLabels,
  getSelectedExchangesForPlacement,
  hasAdExchangeDrillDown,
  normalizeAdvancedPlacementLeaf,
} from '../../../../../../../helper/unified-ad-slot-tree.helper';
import styles from './sub-hierarchy-placements.module.scss';

interface ISubHierarchyPlacements {
  hierarchyLevel: HierarchyLevel;
  /** When set, the row whose `item` matches this level’s `data` is the one that opened the next column (show collapse affordance). */
  expandedChildLevel?: HierarchyLevel;
  selectedPlacements: PlacementWithSelected[];
  handlePlacementCheck: (placement: PlacementWithSelected, checked?: boolean) => void;
  handleBatchPlacementCheck: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
  handleExpandClick: (level: HierarchyLevel) => void;
  parentContext?: {
    channelName?: string;
    campaignObjectiveName?: string;
    adTypeName?: string;
    deviceTypeName?: string;
  };
}

const SubHierarchyPlacements: React.FC<ISubHierarchyPlacements> = ({
  hierarchyLevel,
  expandedChildLevel,
  selectedPlacements,
  handleBatchPlacementCheck,
  handleExpandClick,
  parentContext = {},
}) => {
  const { type, name, data } = hierarchyLevel;
  const { channelName, campaignObjectiveName, adTypeName, deviceTypeName } = parentContext;
  const [searchQuery, setSearchQuery] = React.useState('');
  const isAdExchangeColumn = type === 'adExchange';
  const parentPlacement = isAdExchangeColumn ? data.parentPlacement : undefined;

  const treeContext = useMemo(
    () => ({
      channelName: channelName || undefined,
      campaignObjectiveName: campaignObjectiveName || undefined,
      adTypeName: adTypeName || undefined,
      deviceTypeName: deviceTypeName || undefined,
    }),
    [channelName, campaignObjectiveName, adTypeName, deviceTypeName],
  );

  const flattenPlacements = useCallback(
    (items: any[], context: Partial<PlacementWithSelected> = {}): PlacementWithSelected[] => {
      const placements: PlacementWithSelected[] = [];
      const mergedContext = {
        channelName: context.channelName || treeContext.channelName,
        campaignObjectiveName: context.campaignObjectiveName || treeContext.campaignObjectiveName,
        adTypeName: context.adTypeName || treeContext.adTypeName,
        deviceTypeName: context.deviceTypeName || treeContext.deviceTypeName,
      };

      items.forEach(item => {
        if (item.placementId && item.placementName) {
          const adExchanges = getAdExchangeFromPlacement(item);
          const normalized =
            buildPlacementWithExchanges(item, mergedContext, adExchanges ?? []) ??
            normalizeAdvancedPlacementLeaf(item, mergedContext);

          if (normalized) {
            placements.push({
              ...normalized,
              channelName: mergedContext.channelName,
              campaignObjectiveName: mergedContext.campaignObjectiveName,
              adTypeName: mergedContext.adTypeName,
              deviceTypeName: mergedContext.deviceTypeName,
              aspectRatio: getPlacementAspectRatio(item),
              dimensions: getPlacementDimensions(item),
              adExchange: adExchanges?.length ? adExchanges : normalized.adExchange,
            });
          }
        } else if (item.exchangeName && parentPlacement) {
          const exchangePlacement = buildPlacementWithExchanges(parentPlacement, mergedContext, [item.exchangeName]);
          if (exchangePlacement) {
            placements.push(exchangePlacement);
          }
        } else {
          const children = item.nodes ?? item.data;
          if (Array.isArray(children) && children.length > 0) {
            const newContext = {
              ...mergedContext,
              campaignObjectiveName: item.campaignObjectiveName || mergedContext.campaignObjectiveName,
              adTypeName: item.adTypeName || mergedContext.adTypeName,
              deviceTypeName: item.deviceTypeName || mergedContext.deviceTypeName,
            };
            placements.push(...flattenPlacements(children, newContext));
          }
        }
      });
      return placements;
    },
    [parentPlacement, treeContext],
  );

  const currentLevelItems = useMemo(() => {
    if (isAdExchangeColumn) {
      return data.nodes || [];
    }
    return data.nodes || data.data || [];
  }, [data, isAdExchangeColumn]);

  const allPlacementsInLevel = useMemo(
    () => flattenPlacements(currentLevelItems),
    [currentLevelItems, flattenPlacements],
  );

  const filteredItems = useMemo(() => {
    if (!searchQuery) return currentLevelItems;

    return currentLevelItems.filter((item: Record<string, unknown>) => {
      if (typeof item.exchangeName === 'string') {
        return item.exchangeName.toLowerCase().includes(searchQuery.toLowerCase());
      }

      return Object.values(item)
        .filter((val: unknown): val is string => typeof val === 'string')
        .some((val: string) => val.toLowerCase().includes(searchQuery.toLowerCase()));
    });
  }, [currentLevelItems, searchQuery]);

  const isPlacementFullySelected = useCallback(
    (placementId: string, availableExchanges?: string[]) => {
      const selectedExchanges = getSelectedExchangesForPlacement(selectedPlacements, placementId);
      if (availableExchanges?.length) {
        return availableExchanges.every(exchange => selectedExchanges.includes(exchange));
      }
      return selectedPlacements.some(selected => selected.placementId === placementId);
    },
    [selectedPlacements],
  );

  const hasPayloadExchangesSelected = useCallback(
    (placement: PlacementWithSelected) => {
      const payloadExchanges = placement.adExchange?.length ? placement.adExchange : undefined;
      if (payloadExchanges?.length) {
        const selectedExchanges = getSelectedExchangesForPlacement(selectedPlacements, placement.placementId);
        return payloadExchanges.some(exchange => selectedExchanges.includes(exchange));
      }
      return selectedPlacements.some(selected => selected.placementId === placement.placementId);
    },
    [selectedPlacements],
  );

  const { checked, indeterminate } = useMemo(() => {
    if (isAdExchangeColumn && parentPlacement) {
      const allExchanges = getAdExchangeFromPlacement(parentPlacement) ?? [];
      const selectedExchanges = getSelectedExchangesForPlacement(
        selectedPlacements,
        String(parentPlacement.placementId),
      );
      return {
        checked: selectedExchanges.length === allExchanges.length && allExchanges.length > 0,
        indeterminate: selectedExchanges.length > 0 && selectedExchanges.length < allExchanges.length,
      };
    }

    let selectedCount = 0;
    allPlacementsInLevel.forEach(placement => {
      const availableExchanges = placement.adExchange?.length ? placement.adExchange : undefined;
      if (isPlacementFullySelected(placement.placementId, availableExchanges)) {
        selectedCount += 1;
      }
    });

    return {
      checked: selectedCount === allPlacementsInLevel.length && allPlacementsInLevel.length > 0,
      indeterminate: selectedCount > 0 && selectedCount < allPlacementsInLevel.length,
    };
  }, [allPlacementsInLevel, isAdExchangeColumn, isPlacementFullySelected, parentPlacement, selectedPlacements]);

  const handleBatchSelection = (placements: PlacementWithSelected[], checked: boolean) => {
    if (checked) {
      const target = placements.filter(placement => {
        const availableExchanges = placement.adExchange?.length ? placement.adExchange : undefined;
        return !isPlacementFullySelected(placement.placementId, availableExchanges);
      });
      if (target.length > 0) handleBatchPlacementCheck(target, 'add');
      return;
    }

    const target = placements.filter(placement => hasPayloadExchangesSelected(placement));
    if (target.length > 0) handleBatchPlacementCheck(target, 'remove');
  };

  const getItemSelectionState = useCallback(
    (item: any) => {
      if (isAdExchangeColumn && item.exchangeName && parentPlacement) {
        const selectedExchanges = getSelectedExchangesForPlacement(
          selectedPlacements,
          String(parentPlacement.placementId),
        );
        return {
          checked: selectedExchanges.includes(item.exchangeName),
          indeterminate: false,
        };
      }

      if (item.placementId && item.placementName) {
        const availableExchanges = getAdExchangeFromPlacement(item);
        if (availableExchanges?.length) {
          const selectedExchanges = getSelectedExchangesForPlacement(selectedPlacements, String(item.placementId));
          return {
            checked: selectedExchanges.length === availableExchanges.length,
            indeterminate: selectedExchanges.length > 0 && selectedExchanges.length < availableExchanges.length,
          };
        }

        return {
          checked: selectedPlacements.some(selected => selected.placementId === item.placementId),
          indeterminate: false,
        };
      }

      const childPlacements = flattenPlacements([item]);
      const selectedChildCount = childPlacements.filter((placement: PlacementWithSelected) => {
        const availableExchanges = placement.adExchange?.length ? placement.adExchange : undefined;
        return isPlacementFullySelected(placement.placementId, availableExchanges);
      }).length;

      return {
        checked: selectedChildCount === childPlacements.length && childPlacements.length > 0,
        indeterminate: selectedChildCount > 0 && selectedChildCount < childPlacements.length,
      };
    },
    [flattenPlacements, isAdExchangeColumn, isPlacementFullySelected, parentPlacement, selectedPlacements],
  );

  const hasSubItems = (item: any) => {
    if (hasAdExchangeDrillDown(item)) {
      return true;
    }

    return !item.placementId && ((item.nodes && item.nodes.length > 0) || (item.data && item.data.length > 0));
  };

  const getNextHierarchyLevel = (item: any): HierarchyLevel => {
    if (hasAdExchangeDrillDown(item)) {
      return buildAdExchangeHierarchyLevel(item);
    }

    const hierarchyMap: Record<
      Exclude<HierarchyLevel['type'], 'adExchange'>,
      { nextType: HierarchyLevel['type']; nameKey: string }
    > = {
      channel: { nextType: 'campaignObjective', nameKey: 'campaignObjectiveName' },
      campaignObjective: { nextType: 'adType', nameKey: 'adTypeName' },
      adType: { nextType: 'adType', nameKey: 'adTypeName' },
    };
    const { nextType, nameKey } = hierarchyMap[type as Exclude<HierarchyLevel['type'], 'adExchange'>];
    const itemName = item[nameKey] ?? item.adTypeName ?? item.deviceTypeName ?? name;
    return { type: nextType, name: itemName, data: item };
  };

  const buildHierarchyPath = () => {
    const fullPath: string[] = [];
    if (channelName) fullPath.push(channelName);
    if (campaignObjectiveName) fullPath.push(campaignObjectiveName);
    if (adTypeName) fullPath.push(adTypeName);
    if (deviceTypeName) fullPath.push(deviceTypeName);

    if (!fullPath.includes(name)) {
      fullPath.push(name);
    }

    return fullPath;
  };

  const getRowPlacementPayload = (item: Record<string, any>): PlacementWithSelected[] => {
    if (isAdExchangeColumn && item.exchangeName && parentPlacement) {
      const exchangePlacement = buildPlacementWithExchanges(parentPlacement, treeContext, [item.exchangeName]);
      return exchangePlacement ? [exchangePlacement] : [];
    }

    return flattenPlacements([item]);
  };

  return (
    <div className={styles.container}>
      <div className={styles.column_header}>
        <Breadcrumbs className={styles.breadcrumb_trail} separator=">">
          {buildHierarchyPath().map((pathItem, index) => (
            <Typography key={index} variant="body-regular" color={carterColors['text-900']}>
              {pathItem}
            </Typography>
          ))}
        </Breadcrumbs>
      </div>
      <div className={styles.search_toolbar}>
        <SearchInput
          className={styles.search_input}
          onSearch={setSearchQuery}
          placeholder={isAdExchangeColumn ? 'Search Ad Exchange' : 'Search Placement'}
        />
      </div>
      <div className={styles.select_all_container}>
        <div className={styles.checkbox}>
          <CarterCheckbox
            checked={checked}
            indeterminate={indeterminate}
            onChange={({ target }) => handleBatchSelection(allPlacementsInLevel, target.checked)}
          />
          <Typography variant="body-regular" color={carterColors['text-800']}>
            Select All
          </Typography>
        </div>
        <Typography variant="body-regular" color={carterColors['text-400']}>
          Total Count: {filteredItems?.length}
        </Typography>
      </div>
      {filteredItems.length > 0 ? (
        <div className={styles.available_list}>
          {filteredItems.map((item: Record<string, any>) => {
            const itemName: string =
              item.exchangeName ||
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

            const showPreviewLabels = !isAdExchangeColumn && !hasAdExchangeDrillDown(item);
            const dimensionLabels = showPreviewLabels
              ? getPlacementPreviewLabels(
                  {
                    dimensions: getPlacementDimensions(item),
                    adExchange: getAdExchangeFromPlacement(item),
                  } as PlacementWithSelected,
                  { excludeAdExchange: true },
                )
              : [];

            const rowOpensNextColumn = Boolean(
              expandedChildLevel &&
                hasSubItems(item) &&
                (expandedChildLevel.data === item ||
                  (expandedChildLevel.type === 'adExchange' &&
                    expandedChildLevel.data?.parentPlacement?.placementId === item.placementId)),
            );

            return (
              <div
                key={item.exchangeName || item.placementId || itemName}
                data-active={rowOpensNextColumn}
                data-hierarchy-expanded={rowOpensNextColumn}
                className={styles.category_item}
              >
                <div className={styles.category_info}>
                  <CarterCheckbox
                    checked={itemChecked}
                    indeterminate={itemIndeterminate}
                    onChange={({ target }: React.ChangeEvent<HTMLInputElement>) =>
                      handleBatchSelection(getRowPlacementPayload(item), target.checked)
                    }
                  />
                  <div className={styles.text_wrapper}>
                    <Typography>{itemName}</Typography>
                    {dimensionLabels.length > 0 ? (
                      <PreviewOverflowLabelList items={dimensionLabels} previewMax={3} />
                    ) : null}
                  </div>
                </div>
                {hasSubItems(item) && (
                  <Button
                    size="small"
                    icon={rowOpensNextColumn ? <ChevronLeftIcon /> : <ChevronRightIcon />}
                    variant="tertiary"
                    aria-label={
                      rowOpensNextColumn
                        ? `Collapse nested placements under ${itemName}`
                        : `Expand placements under ${itemName}`
                    }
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
