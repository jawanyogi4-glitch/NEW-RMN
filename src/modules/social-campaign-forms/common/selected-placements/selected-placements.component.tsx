import React from 'react';
import { Typography } from 'shyftlabs-dsl';
import { Breadcrumbs } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { Trash2Icon } from '@/lib/icons';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { groupPlacementsByHierarchy } from '../../ad-item/helper/social-ad-item-form.helper';
import styles from './selected-placements.module.scss';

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

interface ISelectedPlacements {
  emptySelectionText?: string;
  isViewOnly?: boolean;
  selected: PlacementWithSelected[];
  handlePlacementUpdate: (placement: PlacementWithSelected, type: 'add' | 'remove') => void;
}

const SelectedPlacements: React.FC<ISelectedPlacements> = props => {
  const { selected = [], isViewOnly, emptySelectionText = '', handlePlacementUpdate } = props;
  const grouped = groupPlacementsByHierarchy(selected);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography>Selected Placements</Typography>
      </div>
      <div className={styles.body_container}>
        {selected.length > 0 ? (
          <div className={styles.category_list}>
            {grouped.map((item, index) => (
              <div key={`${JSON.stringify(item.hierarchy)}-${index}`}>
                <Breadcrumbs className={styles.hierarchy_list} separator=">">
                  {item.hierarchy.map((h: string, hIndex: number) => (
                    <Typography key={`${h}-${hIndex}`}>{h}</Typography>
                  ))}
                </Breadcrumbs>
                <div className={styles.cat_list}>
                  {item.placements.map((placement: PlacementWithSelected) => (
                    <div key={placement.placementId} className={styles.item}>
                      <div className={styles.row}>
                        <Typography variant="body-medium">{formatPlacementNameWithSizes(placement)}</Typography>
                      </div>
                      {!isViewOnly && (
                        <Trash2Icon
                          className={styles.remove_icon}
                          color="red"
                          onClick={() => handlePlacementUpdate(placement, 'remove')}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <NoDataPlaceholder
            className={styles.no_data}
            title="No Placements Selected"
            description={emptySelectionText || 'Selected placements will be displayed here'}
          />
        )}
      </div>
    </div>
  );
};

export default SelectedPlacements;
