import React, { useMemo } from 'react';
import { Badge, Table, Typography, carterColors } from 'carter-dsl';
import { InfoIcon, LayoutGridIcon } from '@/lib/icons';
import UnifiedEditConfirmDialog from './unified-edit-confirm-dialog.component';
import { getPlacementConfirmColumns } from './placement-confirm-table.helper';
import { PlacementConfirmItem } from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

type ConfirmNewPlacementsModalProps = {
  open: boolean;
  placements: PlacementConfirmItem[];
  onCancel: () => void;
  onConfirm: () => void;
};

const ConfirmNewPlacementsModal: React.FC<ConfirmNewPlacementsModalProps> = ({
  open,
  placements,
  onCancel,
  onConfirm,
}) => {
  const columns = useMemo(() => getPlacementConfirmColumns('Channels'), []);

  return (
    <UnifiedEditConfirmDialog
      open={open}
      icon={<LayoutGridIcon size={20} />}
      title="Confirm new placements"
      onCancel={onCancel}
      onConfirm={onConfirm}
      width="lg"
    >
      <div className={styles.content_container}>
        <Typography variant="heading-medium" color={carterColors['text-primary']}>
          Adding
        </Typography>
        <div className={styles.table_wrap}>
          <Table columns={columns} data={placements} getRowId={row => row.placementId} hidePagination embedded />
        </div>
        <Badge
          status="brand"
          emphasis="subtle"
          className={styles.badge_container}
          size="medium"
          showLeadingIcon
          icon={<InfoIcon size={16} color={carterColors['brand-600']} />}
          children={
            <Typography variant="label-large" color={carterColors['brand-600']}>
              These placements will be synced to your Channel Ad.
            </Typography>
          }
        ></Badge>
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default ConfirmNewPlacementsModal;
