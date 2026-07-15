import { AlertTriangle } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import styles from './copied-from-warning.module.scss';

const CopiedFromWarning = () => {
  const { values } = useFormikContext<UnifiedCreativeFormInput>();
  const { adItem } = useAdItemDetails();

  if (values.sourceId == null) return null;
  const availablePlacementIds = new Set(
    (adItem?.inventory?.placements ?? []).map(placement => String(placement.groupId ?? '').trim()).filter(Boolean),
  );

  const excludedPlacements = (values.placementAssets ?? [])
    .filter(placementAsset => {
      const id = String(placementAsset.placementId ?? '').trim();
      return id && !availablePlacementIds.has(id);
    })
    .map(placementAsset => String(placementAsset.placementName ?? placementAsset.placementId ?? '').trim())
    .filter(Boolean);

  if (excludedPlacements.length === 0) return null;

  return (
    <div className={styles.container}>
      <AlertTriangle size={16} color={carterColors['yellow-700']} className={styles.icon} />
      <div className={styles.content}>
        <Typography variant="caption-semibold" color={carterColors['text-600']}>
          Copied from {values.name} -
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['yellow-700']}>
          {' '}
          {excludedPlacements.length} placement{excludedPlacements.length !== 1 ? 's' : ''} from the original were
          excluded -
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['text-600']}>
          {' '}
          {excludedPlacements.join(', ')} - as they are not part of this campaign&apos;s channel selection.
        </Typography>
      </div>
    </div>
  );
};

export default CopiedFromWarning;
