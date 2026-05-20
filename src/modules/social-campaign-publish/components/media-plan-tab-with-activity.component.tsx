import { FC, MutableRefObject, ReactNode } from 'react';
import { MediaPlanVersionIdObject } from '../helpers/media-plan-types';
import styles from '../styles/media-plan-tab-with-activity.module.scss';
import MediaActivityLogs from './media-activity-logs/media-plan-activity-logs.component';

interface MediaPlanTabWithActivityProps {
  children: ReactNode;
  versionLookup: Record<string, MediaPlanVersionIdObject>;
  mediaPlanId: string;
  activityTitle: string;
  activityLogsRefetchRef: MutableRefObject<(() => void) | null>;
}

export const MediaPlanTabWithActivity: FC<MediaPlanTabWithActivityProps> = ({
  children,
  versionLookup,
  mediaPlanId,
  activityTitle,
  activityLogsRefetchRef,
}) => (
  <div className={styles.tabPanelWithActivity}>
    <div className={styles.tabPanelMain}>{children}</div>
    <aside className={styles.activitySidebar} aria-label="Media plan activity">
      <div className={styles.activityLogs}>
        <MediaActivityLogs
          versionLookup={versionLookup}
          mediaPlanId={mediaPlanId}
          title={activityTitle}
          pageSize={5}
          info="Shows recent updates and changes made to your media plan."
          refetchRef={activityLogsRefetchRef}
        />
      </div>
    </aside>
  </div>
);
