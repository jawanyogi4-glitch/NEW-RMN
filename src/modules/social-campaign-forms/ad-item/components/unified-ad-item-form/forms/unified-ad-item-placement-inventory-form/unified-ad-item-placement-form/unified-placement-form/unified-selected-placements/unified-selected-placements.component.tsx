import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Breadcrumbs } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { CloseIcon } from '@/lib/icons';
import PreviewOverflowLabelList from '@/components/preview-overflow-label-list/preview-overflow-label-list.component';
import { PlacementWithSelected } from '../../../../../../../helper/placement.types';
import { groupPlacementsByHierarchy } from '../../../../../../../helper/social-ad-item-form.helper';
import { getPlacementPreviewLabels } from '../../../../../../../helper/unified-ad-slot-tree.helper';
import styles from './unified-selected-placements.module.scss';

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
        <Typography variant="body-regular" color={carterColors['text-900']}>
          Selected Placements
        </Typography>
      </div>
      <div className={styles.body_container}>
        {selected.length > 0 ? (
          <div className={styles.category_list}>
            {grouped.map((item, index) => (
              <div key={`${JSON.stringify(item.hierarchy)}-${index}`}>
                <Breadcrumbs className={styles.hierarchy_list} separator=">">
                  {item.hierarchy.map((h: string, hIndex: number) => (
                    <Typography variant="body-semibold" color={carterColors['text-900']} key={`${h}-${hIndex}`}>
                      {h}
                    </Typography>
                  ))}
                </Breadcrumbs>
                <div className={styles.cat_list}>
                  {item.placements.map((placement: PlacementWithSelected) => (
                    <div key={placement.placementId} className={styles.item}>
                      <div className={styles.item_content}>
                        <Typography variant="body-medium" color={carterColors['text-900']}>
                          {placement.placementName}
                        </Typography>
                        <PreviewOverflowLabelList items={getPlacementPreviewLabels(placement)} previewMax={3} />
                      </div>
                      {!isViewOnly && (
                        <CloseIcon
                          size={16}
                          className={styles.remove_icon}
                          color={carterColors['brand-400']}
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
            animated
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
