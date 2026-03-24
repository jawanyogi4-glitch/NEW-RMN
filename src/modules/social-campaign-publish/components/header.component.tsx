import { ChevronLeftIcon } from 'lucide-react';
import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import { LabelToolTip } from '@/components/tooltip';
import styles from '../styles/publish-media-plan.module.scss';

interface IPublishMediaPlanHeader {
  onBackClick: () => void;
  ActionComponent?: React.ComponentType;
  VersionSelectorComponent?: React.ComponentType;
  backTitle: string;
  status?: string;
}

const MediaPlanHeader = ({
  onBackClick,
  ActionComponent,
  VersionSelectorComponent,
  backTitle,
  status,
}: IPublishMediaPlanHeader) => {
  return (
    <div className={styles.header_container}>
      <div className={styles.title_container}>
        <button className={styles.back_actions} type="button" onClick={onBackClick}>
          <div className={styles.back_button}>
            <ChevronLeftIcon size={20} />
          </div>
          <Typography fontWeight="Medium" color={carterColors['brand-600']} trimLength={20}>
            {backTitle}
          </Typography>
        </button>
        <div className={styles.title_actions}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            <LabelToolTip
              buttonProps={{
                style: { color: carterColors['links-blue'] },
              }}
              label="Media Plan Summary"
            />
          </Typography>
          <StatusChip label={status as string} {...(status === 'accepted' && { variant: 'completed' })} />
          {VersionSelectorComponent && <VersionSelectorComponent />}
        </div>
        <div className={styles.actions_container}>{ActionComponent ? <ActionComponent /> : null}</div>
      </div>
    </div>
  );
};

export default MediaPlanHeader;
