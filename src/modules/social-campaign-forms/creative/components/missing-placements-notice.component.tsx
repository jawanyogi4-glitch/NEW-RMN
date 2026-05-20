import { Typography, CarterAccordion, carterColors, Chip } from 'shyftlabs-dsl';
import styles from '../styles/missing-placements-notice.module.scss';
import { MissingPlacementsNoticeProps } from '../types/creative-studio';
import { formatPlacementName } from '../../helpers/unified-placement-form-v2.helper';

const MissingPlacementsNotice: React.FC<MissingPlacementsNoticeProps> = ({ groups }) => {
  if (!groups || groups.length === 0) return null;

  return (
    <div className={styles.groups_container}>
      {groups.map(group => (
        <CarterAccordion
          key={group.channelName}
          title={
            <div className={styles.channel_title}>
              {group.logoUrl ? (
                <img
                  src={group.logoUrl}
                  alt={`${group.channelName} logo`}
                  className={styles.channel_logo}
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                />
              ) : null}
              <Typography color={carterColors['text-900']}>
                {group.channelName}
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-600']}>
                {group.placements.length} placements missing
              </Typography>
            </div>
          }
          headerPadding="12px"
          contentPadding={12}
          variant="secondary"
          backgroundColor={carterColors['white']}
        >
          <div className={styles.placements_container}>
            {group.placements.map((p, index) => (
              <Chip
                key={p.id || `placement-${index}`}
                label={formatPlacementName(p.name || 'Unnamed Placement')}
                color={carterColors['white']}
              />
            ))}
          </div>
        </CarterAccordion>
      ))}
    </div>
  );
};

export default MissingPlacementsNotice;


