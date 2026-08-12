import React, { useMemo } from 'react';
import { Badge, Table, Typography, carterColors } from 'carter-dsl';
import { CircleCheck, InfoIcon } from 'lucide-react';
import { LayoutGridIcon } from '@/lib/icons';
import UnifiedEditConfirmDialog from './unified-edit-confirm-dialog.component';
import { getPlacementConfirmColumns } from './placement-confirm-table.helper';
import { PlacementConfirmItem } from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

type ConfirmPlacementRemovalModalProps = {
  open: boolean;
  placements: PlacementConfirmItem[];
  siblingCreativesNote?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

const ConfirmPlacementRemovalModal: React.FC<ConfirmPlacementRemovalModalProps> = ({
  open,
  placements,
  siblingCreativesNote,
  onCancel,
  onConfirm,
}) => {
  const columns = useMemo(() => getPlacementConfirmColumns('Channel'), []);

  return (
    <UnifiedEditConfirmDialog
      open={open}
      icon={<LayoutGridIcon size={20} />}
      title="Confirm placement removal."
      variant="error"
      onCancel={onCancel}
      onConfirm={onConfirm}
      confirmVariant="danger"
      width="lg"
    >
      <div className={styles.content_container}>
        <Typography variant="heading-medium" color={carterColors['text-primary']}>
          Removing
        </Typography>
        <Badge
          status="information"
          emphasis="subtle"
          className={styles.badge_container}
          size="medium"
          showLeadingIcon
          icon={<InfoIcon size={16} color={carterColors['orange-500']} />}
        >
          <Typography variant="label-large" color={carterColors['orange-500']}>
            Removing the placement might affect ad delivery or mark certain creatives on the channel as Inactive.
          </Typography>
        </Badge>
        <div className={styles.table_wrap}>
          <Table columns={columns} data={placements} getRowId={row => row.placementId} hidePagination embedded />
        </div>

        {siblingCreativesNote ? (
          <Badge
            status="positive"
            emphasis="subtle"
            className={styles.badge_container}
            size="medium"
            showLeadingIcon
            icon={<CircleCheck size={16} color={carterColors['green-600']} />}
          >
            <Typography variant="label-large" color={carterColors['green-600']}>
              {siblingCreativesNote}
            </Typography>
          </Badge>
        ) : null}
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default ConfirmPlacementRemovalModal;
