import React, { useEffect, useRef, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';

import { ChannelData, PlacementWithSelected } from '../../ad-item/helper/placement.types';
import SelectedPlacements from '../selected-placements/selected-placements.component';
import SubHierarchyPlacements from '../sub-hierarchy-placements/sub-hierarchy-placements.component';
import AvailablePlacements from '../available-placements/avaialble-placements.component';
import {
  HierarchyLevel,
  getHierarchyHeaderText,
  buildParentContext,
  updateHierarchy,
  scrollContainerToRight,
} from './unified-placement-form.helpers';
import styles from './unified-placement-form.module.scss';

interface ITargetingPlacementsForm {
  isEditable?: boolean;
  emptySelectionText?: string;
  selectedPlacements?: PlacementWithSelected[];
  channels: ChannelData[];
  updateSelectedPlacement: (placement: PlacementWithSelected, operation: 'add' | 'remove') => void;
  updateBatchPlacements: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
}

const TargetingPlacementsForm: React.FC<ITargetingPlacementsForm> = props => {
  const {
    isEditable = true,
    selectedPlacements = [],
    channels,
    emptySelectionText,
    updateSelectedPlacement,
    updateBatchPlacements,
  } = props;

  const [hierarchy, setHierarchy] = useState<HierarchyLevel[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const renderHierarchyElements = () => {
    const parentContext = buildParentContext(hierarchy);

    return hierarchy.map((item, index) => (
      <SubHierarchyPlacements
        key={`${item.type}-${item.name}`}
        hierarchyLevel={item}
        parentContext={parentContext}
        selectedPlacements={selectedPlacements}
        handleBatchPlacementCheck={updateBatchPlacements}
        handlePlacementCheck={(placement, checked) => updateSelectedPlacement(placement, checked ? 'add' : 'remove')}
        handleExpandClick={level => handleExpandClick(level, index + 1)}
      />
    ));
  };

  const handleScrollToRight = () => {
    scrollContainerToRight(containerRef.current);
  };

  const handleExpandClick = (level: HierarchyLevel, index: number) => {
    setHierarchy(prev => updateHierarchy(prev, level, index));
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
          <AvailablePlacements
            channels={channels}
            selectedPlacements={selectedPlacements}
            handleExpandClick={handleExpandClick}
            updateSelectedPlacement={updateSelectedPlacement}
            updateBatchPlacements={updateBatchPlacements}
            handleCloseAllHierarchy={handleCloseAllHierarchy}
          />
        )}
        {hierarchy.length > 0 && (
          <div ref={containerRef} className={styles.hierarchy_container}>
            <div className={styles.header}>
              <Typography variant="body-medium" color={carterColors['text-800']}>
                {getHierarchyHeaderText(hierarchy[0])}
              </Typography>
            </div>
            <div className={styles.hierarchy_list}>{renderHierarchyElements()}</div>
          </div>
        )}
        <div className={styles.selected_container}>
          <SelectedPlacements
            selected={selectedPlacements}
            isViewOnly={!isEditable}
            emptySelectionText={emptySelectionText}
            handlePlacementUpdate={updateSelectedPlacement}
          />
        </div>
      </div>
    </div>
  );
};

export default TargetingPlacementsForm;
