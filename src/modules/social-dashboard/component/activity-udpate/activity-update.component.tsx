import React from 'react';
import { carterColors, Typography, Badge, Tooltip } from 'shyftlabs-dsl';
import { InfoIcon } from '@/lib/icons';
import { mockUpdates } from '../../helpers/social.data';
import styles from './activity-update.module.scss';
import { CampaignUpdate, UpdateStyles, ActivityUpdateComponentProps } from './activity-update.types';

const getUpdateStyles = (type: CampaignUpdate['type'], isNew: boolean): UpdateStyles => {
  const baseStyles: UpdateStyles = {
    dotColor: '',
    tagBackgroundColor: '',
    tagTextColor: '',
  };

  switch (type) {
    case 'frequency_cap_increased':
    case 'targeting_expanded':
      return {
        ...baseStyles,
        dotColor: isNew ? carterColors['green-500'] : carterColors['grey-600'],
        tagBackgroundColor: carterColors['green-200'],
        tagTextColor: carterColors['green-700'],
      };
    case 'creative_paused':
    case 'delete_creatives':
      return {
        ...baseStyles,
        dotColor: isNew ? carterColors['red-500'] : carterColors['grey-600'],
        tagBackgroundColor: carterColors['red-200'],
        tagTextColor: carterColors['red-700'],
      };
    default:
      return {
        ...baseStyles,
        dotColor: carterColors['grey-600'],
        tagBackgroundColor: carterColors['grey-200'],
        tagTextColor: carterColors['grey-800'],
      };
  }
};

export const ActivityUpdateComponent: React.FC<ActivityUpdateComponentProps> = ({
  updates = mockUpdates,
  showHeader = true,
  maxItems,
  onUpdateClick,
}) => {
  const newUpdatesCount = updates.filter(update => update.isNew).length;
  const displayUpdates = maxItems ? updates.slice(0, maxItems) : updates;

  return (
    <div className={styles.container}>
      {showHeader && (
        <div className={styles.header_container}>
          <div className={styles.title_section}>
            <Typography variant="h3-semibold" color={carterColors['text-900']}>
              Campaign Updates
            </Typography>
            <Tooltip title="View campaign activity and recent changes">
              <InfoIcon size={16} color={carterColors['text-600']} />
            </Tooltip>
          </div>
          {newUpdatesCount > 0 && <Badge color={carterColors['green-500']} label={`${newUpdatesCount} new`} />}
        </div>
      )}

      <div className={styles.timeline_container}>
        {displayUpdates.map((update, index) => {
          const updateStyles = getUpdateStyles(update.type, update.isNew);
          const isLast = index === displayUpdates.length - 1;

          return (
            <div
              key={update.id}
              className={styles.update_item}
              onClick={() => onUpdateClick?.(update)}
              style={{ cursor: onUpdateClick ? 'pointer' : 'default' }}
            >
              <div className={styles.timeline_dot_container}>
                <div className={styles.timeline_dot} style={{ backgroundColor: updateStyles.dotColor }} />
                {!isLast && <div className={styles.timeline_line} />}
              </div>

              <div className={styles.update_content}>
                <div className={styles.update_header}>
                  <div
                    className={styles.status_tag}
                    style={{
                      backgroundColor: updateStyles.tagBackgroundColor,
                      color: updateStyles.tagTextColor,
                    }}
                  >
                    <Typography variant="caption-medium">{update.title}</Typography>
                  </div>
                </div>

                <div className={styles.update_description}>
                  <Typography variant="body-regular" color={carterColors['text-700']}>
                    {update.description}
                  </Typography>
                </div>

                <div className={styles.update_timestamp}>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    {update.timestamp}
                  </Typography>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
