import { FC, MutableRefObject, ReactNode } from 'react';
import { Callout } from 'carter-dsl';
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
  <>
    <Callout
      title="Some details in your Media Plan may look slightly different from what you originally entered. This is
                                    because our system automatically aligns your inputs with the requirements of each advertising platform to
                                    ensure your campaigns run smoothly and perform as intended. You may also notice additional fields that
                                    weren’t visible during campaign setup. These represent the exact values and configurations that will be
                                    passed to each platform. In other words, the Media Plan shows you the final deployment-ready details so
                                    you can review everything before publishing."
    />
    <div className={styles.tabPanelWrapper}>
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
  </>
);
