import { carterColors, Chip, Typography } from 'shyftlabs-dsl';
import { UnifiedCreative } from 'types';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';
import { convertToTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { LabelToolTip } from '@/components/tooltip';
import styles from './unified-creative-card.module.scss';
import UnifiedCreativePreviewTile from './unified-creative-preview-tile/unified-creative-preview-tile.component';

interface UnifiedCreativeCardProps {
  creative: UnifiedCreative;
  refreshList: () => void;
  onViewDetailsClick: (creative: UnifiedCreative) => void;
}

const UnifiedCreativeCard: React.FC<UnifiedCreativeCardProps> = ({ creative, refreshList, onViewDetailsClick }) => {
  return (
    <div className={styles.container}>
      <UnifiedCreativePreviewTile
        creative={creative}
        refreshList={refreshList}
        onViewDetailsClick={onViewDetailsClick}
      />

      <div className={styles.body_container}>
        <div className={styles.creative_id_container}>
          <Chip className={styles.creative_id_chip} label={creative.id} disabled />
          <LabelToolTip
            label={creative.name ?? ''}
            trimLength={20}
            onClick={() => onViewDetailsClick(creative)}
            buttonProps={{ style: { color: carterColors['links-blue'], textDecorationLine: 'underline' } }}
          />
        </div>
        <div className={styles.status_type_container}>
          {getStatusChipForSocialCampaign(creative)}
          <Typography variant="body-medium" color={carterColors['text-600']}>
            {convertToTitleCase(creative.type as string)}
          </Typography>
        </div>

        <div className={styles.metrics_container}>
          <FieldItem
            label="Impressions"
            value={<NumericHelper value={creative.impressions} mode="none" showTooltip />}
          />
          <FieldItem label="Clicks" value={<NumericHelper value={creative.clicks} mode="none" showTooltip />} />
          <FieldItem label="CTR" value={<NumericHelper value={creative.ctr} mode="percentage" showTooltip />} />
          <FieldItem label="Average CPC" value={<NumericHelper value={creative.cpc} showTooltip />} />
          <FieldItem label="ROAS" value={<NumericHelper value={creative.roas} mode="none" showTooltip />} />
        </div>
      </div>

      <div className={styles.footer_container}>
        <div className={styles.footer_item}>
          <Typography>Created</Typography>
          <DateTime date={creative.createdAt} dateFormat={DATE_FORMAT.MMM_DD_YYYY} hideTime />
        </div>
        <div className={styles.footer_item}>
          <Typography>Updated</Typography>
          <DateTime date={creative.updatedAt} dateFormat={DATE_FORMAT.MMM_DD_YYYY} hideTime />
        </div>
      </div>
    </div>
  );
};

export default UnifiedCreativeCard;
