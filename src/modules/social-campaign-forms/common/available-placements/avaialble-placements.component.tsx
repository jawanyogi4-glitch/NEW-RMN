import React, { useState, useMemo } from 'react';
import { Button, CarterCheckbox, SearchInput, Typography } from 'shyftlabs-dsl';
import { ChevronRightIcon, MinusIcon } from '@/lib/icons';
import { Breadcrumbs } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { ChannelData, PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { flattenPlacementData, getBreadCrumbForPlacement } from '../../ad-item/helper/social-ad-item-form.helper';
import { HierarchyLevel } from '../unified-placement-form/unified-placement-form.helpers';
import styles from './available-placements.module.scss';

/**
 * Formats placement name with dimensions
 * E.g., "Feed Image (1080x1080) (1200x628)"
 */
const formatPlacementNameWithSizes = (placement: any): string => {
  const baseName = placement.placementName || 'Unknown Placement';

  // Handle both dimensions (string) and sizes (array) properties
  let dimensionsStr = '';

  if (placement.dimensions) {
    // dimensions is a comma-separated string like "1080x1080, 1200x628"
    dimensionsStr = placement.dimensions;
  } else if (Array.isArray(placement.sizes) && placement.sizes.length > 0) {
    // sizes is an array like ["1080x1080", "1200x628"]
    dimensionsStr = placement.sizes.filter(Boolean).join(', ');
  }

  if (!dimensionsStr) {
    return baseName;
  }

  const sizes = dimensionsStr
    .split(',')
    .map((size: string) => size.trim())
    .filter(Boolean)
    .map((size: string) => `(${size})`)
    .join(' ');

  return sizes ? `${baseName} ${sizes}` : baseName;
};

interface IAvailablePlacements {
  channels: ChannelData[];
  selectedPlacements: PlacementWithSelected[];
  handleExpandClick: (level: HierarchyLevel, index: number) => void;
  updateSelectedPlacement: (placement: PlacementWithSelected, operation: 'add' | 'remove') => void;
  updateBatchPlacements: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
  handleCloseAllHierarchy: () => void;
}

/**
 * Extracts all placements from a channel. Supports both getUnifiedAdSlots (channel.data)
 * and getUnifiedAdSlotsAdvanced (channel.nodes -> adType.nodes -> deviceType.nodes) response shapes.
 */
export const getChannelPlacements = (channel: ChannelData): PlacementWithSelected[] => {
  const placements: PlacementWithSelected[] = [];
  const channelData = channel as ChannelData & { nodes?: any[] };

  // New structure: getUnifiedAdSlotsAdvanced (channel.nodes -> nodes -> nodes)
  if (channelData.nodes && Array.isArray(channelData.nodes)) {
    channelData.nodes.forEach((adTypeNode: any) => {
      adTypeNode.nodes?.forEach((deviceTypeNode: any) => {
        deviceTypeNode.nodes?.forEach((placement: any) => {
          if (placement.placementId && placement.placementName) {
            const aspectRatio =
              placement.aspectRatio ??
              (Array.isArray(placement.aspectRatios) ? placement.aspectRatios?.filter(Boolean)[0] : undefined);
            const dimensions =
              placement.dimensions ?? (Array.isArray(placement.sizes) ? placement.sizes?.filter(Boolean).join(', ') : undefined);
            placements.push({
              ...placement,
              channelName: channelData.channelName || undefined,
              adTypeName: adTypeNode.adTypeName || undefined,
              adSlotId: placement.adSlotId,
              dimensions,
              aspectRatio: aspectRatio ? String(aspectRatio) : undefined,
            });
          }
        });
      });
    });
    return placements;
  }

  // Legacy structure: getUnifiedAdSlots (channel.data)
  const traverse = (items: any[], context: any = {}) => {
    items.forEach(item => {
      if (item.placementId && item.placementName) {
        placements.push({
          ...item,
          channelName: channelData.channelName || undefined,
          campaignObjectiveName: context.campaignObjectiveName || item.campaignObjectiveName || undefined,
          adTypeName: context.adTypeName || item.adTypeName || undefined,
          platformName: context.platformName || item.platformName || undefined,
          placementGroupName: context.placementGroupName || item.placementGroupName || undefined,
          adSlotId: item.adSlotId,
          dimensions: item.dimensions,
          aspectRatio: item.aspectRatio,
        });
      } else if (item.data && Array.isArray(item.data)) {
        const newContext = { ...context };
        if (item.campaignObjectiveName) newContext.campaignObjectiveName = item.campaignObjectiveName;
        if (item.adTypeName) newContext.adTypeName = item.adTypeName;
        if (item.platformName) newContext.platformName = item.platformName;
        if (item.placementGroupName) newContext.placementGroupName = item.placementGroupName;
        traverse(item.data, newContext);
      }
    });
  };

  if (channelData.data) {
    traverse(channelData.data);
  }
  return placements;
};

const AvailablePlacements: React.FC<IAvailablePlacements> = props => {
  const {
    channels,
    selectedPlacements,
    handleExpandClick,
    updateSelectedPlacement,
    updateBatchPlacements,
    handleCloseAllHierarchy,
  } = props;

  const [searchQuery, setSearchQuery] = useState('');

  const allPlacements = useMemo(() => flattenPlacementData(channels), [channels]);

  const filteredData = useMemo(() => {
    if (!searchQuery) {
      return channels;
    }

    // Filter placements based on search
    const filteredPlacements = allPlacements.filter(
      placement =>
        placement.placementName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        placement.channelName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        placement.adTypeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        placement.platformName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        placement.placementGroupName?.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    return filteredPlacements;
  }, [channels, allPlacements, searchQuery]);


  const getChannelSelectionState = (channel: ChannelData) => {
    const channelPlacements = getChannelPlacements(channel);
    const selectedCount = channelPlacements.filter(placement =>
      selectedPlacements.some(selected => selected.placementId === placement.placementId),
    ).length;

    const total = channelPlacements.length;

    return {
      checked: selectedCount === total && total > 0,
      indeterminate: selectedCount > 0 && selectedCount < total,
      totalCount: total,
    };
  };

  const handleChannelCheckboxChange = (channel: ChannelData, checked: boolean) => {
    const channelPlacements = getChannelPlacements(channel);

    if (checked) {
      const unselectedPlacements = channelPlacements.filter(
        placement => !selectedPlacements.some(selected => selected.placementId === placement.placementId),
      );
      if (unselectedPlacements.length > 0) {
        updateBatchPlacements(unselectedPlacements, 'add');
      }
    } else {
      const selectedInChannel = selectedPlacements.filter(selected =>
        channelPlacements.some(placement => placement.placementId === selected.placementId),
      );
      if (selectedInChannel.length > 0) {
        updateBatchPlacements(selectedInChannel, 'remove');
      }
    }
  };

  const isChannelExpanded = (_channelName: string) => {
    // You can implement expansion logic here if needed
    return false;
  };

  const hasSubItems = (channel: ChannelData) => {
    const ch = channel as ChannelData & { nodes?: any[] };
    return (ch.data && ch.data.length > 0) || (ch.nodes && ch.nodes.length > 0);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query) {
      handleCloseAllHierarchy();
    }
  };

  if (searchQuery && Array.isArray(filteredData)) {
    return (
      <div className={styles.container}>
        <SearchInput onSearch={handleSearch} placeholder="Search Placements" />
        <div className={styles.available_list}>
          {filteredData.length > 0 ? (
            <div className={styles.list_container}>
              {/* REVISIT for any */}
              {filteredData.map((placement: any) => {
                const hierarchyList = getBreadCrumbForPlacement(placement);
                return (
                  <div key={placement?.placementId as string} className={styles.category_item}>
                    <div className={styles.category_info} data-search={true}>
                      <CarterCheckbox
                        checked={selectedPlacements.some(item => item.placementId === placement.placementId)}
                        onChange={({ target }) => updateSelectedPlacement(placement, target.checked ? 'add' : 'remove')}
                      />
                      <div>
                        <Typography>{formatPlacementNameWithSizes(placement)}</Typography>
                        <Breadcrumbs className={styles.hierarchy_container} separator=">">
                          {hierarchyList.map((parent, index) => (
                            <Typography
                              key={parent}
                              variant={'caption-regular'}
                              color={index === hierarchyList.length - 1 ? 'blue' : 'gray'}
                            >
                              {parent}
                            </Typography>
                          ))}
                        </Breadcrumbs>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <NoDataPlaceholder title="No Placements Found" className={styles.empty_container} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <SearchInput onSearch={handleSearch} placeholder="Search Placements" />
      <div className={styles.available_list}>
        <div className={styles.list_container}>
          {channels?.map(channel => {
            const isExpanded = isChannelExpanded(channel.channelName || '');
            const channelSelectionState = getChannelSelectionState(channel);

            return (
              <div key={channel.channelName} data-active={isExpanded} className={styles.category_item}>
                <div className={styles.category_info}>
                  <CarterCheckbox
                    checked={channelSelectionState.checked}
                    indeterminate={channelSelectionState.indeterminate}
                    onChange={({ target }) => handleChannelCheckboxChange(channel, target.checked)}
                  />
                  <div>
                    <Typography>{channel.channelName || ''}</Typography>
                  </div>
                </div>
                {hasSubItems(channel) && (
                  <Button
                    size="small"
                    icon={isExpanded ? <MinusIcon /> : <ChevronRightIcon />}
                    variant="tertiary"
                    onClick={() =>
                      handleExpandClick(
                        {
                          type: 'channel',
                          name: channel.channelName || '',
                          data: channel,
                        },
                        0,
                      )
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AvailablePlacements;
