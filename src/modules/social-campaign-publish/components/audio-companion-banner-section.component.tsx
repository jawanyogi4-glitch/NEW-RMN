import type { FC } from 'react';
import { Typography, Badge, carterColors } from 'shyftlabs-dsl';
import type { AudioCompanionBannerSectionModel } from '../helpers/media-plan-creative-detail.helper';
import styles from '../styles/audio-companion-banner-section.module.scss';

export interface AudioCompanionBannerSectionProps {
  model: AudioCompanionBannerSectionModel;
}

const MetaCell = ({ label, value }: { label: string; value: string }) => (
  <div className={styles.metaCell}>
    <div className={styles.metaLabel}>
      <Typography variant="caption-medium" color={carterColors['text-600']}>
        {label}
      </Typography>
    </div>
    <div className={styles.metaValue}>
      <Typography variant="body-medium" color={carterColors['text-800']}>
        {value}
      </Typography>
    </div>
  </div>
);

export const AudioCompanionBannerSection: FC<AudioCompanionBannerSectionProps> = ({ model }) => (
  <section className={styles.section} aria-label="Companion banner">
    <div className={styles.sectionHeader}>
      <div className={styles.sectionTitle}>
        <Typography variant="caption-semibold" color={carterColors['text-900']}>
          Companion banner
        </Typography>
      </div>
      <Badge variant="secondary" label={model.sizeBadge} />
    </div>

    <div className={styles.body}>
      <div className={styles.previewColumn}>
        <div className={styles.previewFrame}>
          <div className={styles.thumbWrap}>
            <div className={styles.thumbCard}>
              <span className={styles.thumbDivider} aria-hidden />
              <div className={styles.thumbImgSlot}>
                <img src={model.imageUrl} alt="Companion banner preview" className={styles.thumbImg} />
              </div>
              <span className={styles.thumbDivider} aria-hidden />
              <span className={styles.thumbDivider} aria-hidden />
            </div>
          </div>
        </div>
        <div className={styles.legend} aria-hidden>
          <span className={styles.legendItem}>
            <span className={styles.legendDot_played} />
            <Typography variant="caption-medium" color={carterColors['text-600']}>
              Played portion
            </Typography>
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendDot_remaining} />
            <Typography variant="caption-medium" color={carterColors['text-600']}>
              Remaining
            </Typography>
          </span>
        </div>
      </div>

      <div className={styles.metaGrid}>
        <MetaCell label="Format" value={model.format} />
        <MetaCell label="Duration" value={model.duration} />
        <MetaCell label="Placements" value={model.placements} />
        <MetaCell label="Devices" value={model.devices} />
        <MetaCell label="Companion Size" value={model.companionSizeDisplay} />
        <MetaCell label="Skip type" value={model.skipType} />
      </div>
    </div>
  </section>
);
