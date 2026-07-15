import React, { useEffect, useRef, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';

import { ChannelData, PlacementWithSelected } from '../../../../../../helper/placement.types';
import {
  HierarchyLevel,
  getMillerColumnsSectionTitle,
  buildParentContext,
  updateHierarchy,
  scrollContainerToRight,
} from '../../../../../../helper/unified-placement-form.helpers';
import SelectedPlacements from './unified-selected-placements/unified-selected-placements.component';
import SubHierarchyPlacements from './sub-hierarchy-placements/sub-hierarchy-placements.component';
import AvailablePlacements from './available-placements/available-placements.component';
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

  const hasHierarchy = isEditable && hierarchy.length > 0;

  return (
    <div className={styles.container}>
      <div
        className={`${styles.horizontal_container} ${hasHierarchy ? styles.horizontal_container_with_hierarchy : ''}`}
      >
        {isEditable && (
          <div className={styles.available_container}>
            <div className={styles.available_header}>
              <Typography variant="body-regular" color={carterColors['text-900']}>
                Channels & Placements
              </Typography>
            </div>
            <div className={styles.available_body}>
              <AvailablePlacements
                channels={channels}
                selectedPlacements={selectedPlacements}
                hierarchy={hierarchy}
                handleExpandClick={handleExpandClick}
                updateSelectedPlacement={updateSelectedPlacement}
                updateBatchPlacements={updateBatchPlacements}
                handleCloseAllHierarchy={handleCloseAllHierarchy}
              />
              {hierarchy.length > 0 && (
                <div className={styles.hierarchy_section}>
                  <div className={styles.hierarchy_section_header}>
                    <Typography variant="body-regular" color={carterColors['text-900']} textAlign="center">
                      {getMillerColumnsSectionTitle(hierarchy)}
                    </Typography>
                  </div>
                  <div ref={containerRef} className={styles.hierarchy_scroll}>
                    <div
                      className={`${styles.hierarchy_list} ${
                        hierarchy.length === 1 ? styles.hierarchy_list_single_column : ''
                      }`}
                    >
                      {hierarchy.map((item, index) => (
                        <div key={`${item.type}-${item.name}`} className={styles.hierarchy_column}>
                          <SubHierarchyPlacements
                            hierarchyLevel={item}
                            parentContext={buildParentContext(hierarchy)}
                            expandedChildLevel={hierarchy[index + 1]}
                            selectedPlacements={selectedPlacements}
                            handleBatchPlacementCheck={updateBatchPlacements}
                            handlePlacementCheck={(placement, checked) =>
                              updateSelectedPlacement(placement, checked ? 'add' : 'remove')
                            }
                            handleExpandClick={level => handleExpandClick(level, index + 1)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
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
