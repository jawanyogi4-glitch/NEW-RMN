import { Typography, carterColors } from 'shyftlabs-dsl';
import { Tooltip } from '@/lib/material-ui';
import { CheckCircle2, PlusIcon } from '@/lib/icons';
import styles from './unified-campaign-info-header.module.scss';

const AD_TYPE_OPTIONS = [
  { id: 'display', label: '📺 Display' },
  { id: 'video', label: '🎬 Video' },
  { id: 'native', label: '📰 Native' },
  { id: 'audio', label: '🎵 Audio' },
  { id: 'ctv', label: '🎥 CTV' },
];

const UnifiedCampaignInfoHeader = () => {
  const firstThreeOptions = AD_TYPE_OPTIONS.slice(0, 3);
  const remainingAdTypes = AD_TYPE_OPTIONS.slice(firstThreeOptions.length);
  return (
    <div className={styles.container}>
      <Typography variant="h2-semibold" color={carterColors['text-900']}>
        Getting Started
      </Typography>
      <Typography variant="body-regular" color={carterColors['text-600']}>
        Name your campaign, choose an objective, and set ownership. This single unified campaign will run across all
        channels and ad types — the system adapts delivery automatically.
      </Typography>
      <div className={styles.campaign_type_row} role="radiogroup" aria-label="Campaign type">
        <div className={styles.pill} data-active>
          <CheckCircle2 strokeWidth={2.5} size={14} color={carterColors['green-500']} />
          <Typography variant="caption-regular" color={carterColors['green-700']}>
            Unified campaign
          </Typography>
        </div>

        {firstThreeOptions.map(item => (
          <div className={styles.pill} key={item.id}>
            <Typography variant="caption-regular" color={carterColors['brand-700']}>
              {item.label}
            </Typography>
          </div>
        ))}

        <Tooltip
          classes={{ tooltip: styles.ad_types_tooltip }}
          title={
            <div className={styles.ad_types_tooltip_list} data-testid="remaining-ad-types-tooltip">
              {remainingAdTypes.map(item => (
                <Typography key={item.id} variant="caption-regular" color={carterColors['text-600']}>
                  {item.label}
                </Typography>
              ))}
            </div>
          }
        >
          <div className={styles.pill} data-hoverable>
            <PlusIcon size={14} color={carterColors['brand-700']} />
            <Typography variant="caption-regular" color={carterColors['brand-700']}>
              More
            </Typography>
          </div>
        </Tooltip>
      </div>
    </div>
  );
};

export default UnifiedCampaignInfoHeader;
