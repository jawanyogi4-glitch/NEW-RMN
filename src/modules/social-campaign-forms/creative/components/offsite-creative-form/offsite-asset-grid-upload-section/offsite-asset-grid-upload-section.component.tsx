import React, { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { ImageIcon } from '@/lib/icons';
import {
  EditableAssetTranslation,
  groupOffsiteCreativeAssets,
  OFFSITE_CREATIVE_FORM_NOTES,
} from '../../../helper/offsite-creative-form.helper';
import styles from '../../../styles/offsite-creative-edit-form.module.scss';

type OffsiteAssetGridUploadSectionProps = {
  assets: EditableAssetTranslation[];
  renderAssetField: (asset: EditableAssetTranslation) => React.ReactNode;
  /** When false, renders only the grouped asset fields (no outer card). */
  withCard?: boolean;
  cardTitle?: string;
  cardSubtitle?: string;
};

const OffsiteAssetGridUploadSection: React.FC<OffsiteAssetGridUploadSectionProps> = ({
  assets,
  renderAssetField,
  withCard = true,
  cardTitle = OFFSITE_CREATIVE_FORM_NOTES.creativeUpload.cardTitle,
  cardSubtitle = OFFSITE_CREATIVE_FORM_NOTES.creativeUpload.cardSubtitle,
}) => {
  const groupedAssets = useMemo(() => {
    const grouped = groupOffsiteCreativeAssets(assets);
    return Array.from(grouped.entries()).sort(([left], [right]) => left - right);
  }, [assets]);

  if (!assets.length) return null;

  const content = groupedAssets.map(([index, assetFields]) => (
    <div key={index} className={styles.asset_section}>
      {groupedAssets.length > 1 && (
        <div className={styles.asset_index_title}>
          <Typography variant="body-semibold" color={carterColors['text-800']}>
            Asset {index + 1}
          </Typography>
        </div>
      )}
      <div className={styles.fields_grid}>{assetFields.map(renderAssetField)}</div>
    </div>
  ));

  if (!withCard) {
    return <>{content}</>;
  }

  return (
    <FormCardLayout
      headerProps={{
        icon: <ImageIcon />,
        title: cardTitle,
        subTitle: cardSubtitle,
      }}
    >
      {content}
    </FormCardLayout>
  );
};

export default OffsiteAssetGridUploadSection;
