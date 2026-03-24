// Updated MediaActivityLogs component to work without mediaPlanId
import { carterColors, Tooltip, Typography, Button } from 'shyftlabs-dsl';
import { useMemo, useEffect, useState, useCallback, useRef } from 'react';
import useSWR, { mutate } from 'swr';
import { ActivityType, UnifiedRecentActivityDocument } from 'types';
import { useRouter } from 'next/router';
import { ExternalIcon, InfoIcon, Loader2 } from '@/lib/icons';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import { toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { MediaPlanVersionIdObject } from '../../helpers/media-plan-types';
import styles from './media-plan-activity-logs.module.scss';

interface MediaActivityLogsProps {
  versionLookup?: Record<string, MediaPlanVersionIdObject>;
  mediaPlanId?: string;
  parentDashbaord?: boolean;
  height?: number;
  title?: string;
  info: string;
  refetchRef?: React.MutableRefObject<(() => void) | null>;
  pageSize?: number;
  enableInfiniteLoading?: boolean;
  showAllActivities?: boolean; // New prop to show all activities when no mediaPlanId
}

const getTypeClass = (type: string) => {
  const classMap: Record<string, string> = {
    MEDIA_PLAN_CREATED: styles.media_plan_created,
    Campaign_Updated: styles.updates,
    NEW_AD_ITEM_ADDED_TO_MEDIA_PLAN: styles.addition,
    Updated_Creative: styles.updates,
    NEW_CREATIVE_ADDED_TO_MEDIA_PLAN: styles.addition,
    NEW_VERSION: styles.new_version,
    Media_Plan_Updated: styles.updates,
    Budget_Changes: styles.updates,
    MEDIA_PLAN_PUBLISHED: styles.publish,
    MEDIA_PLAN_PUBLISHING_FAILED: styles.publish_failed,
  };
  return classMap[type] || styles.default;
};

const getCreatorTypeClass: (type: 'MANUAL' | 'AUTO') => string = type => {
  const classMap: Record<'MANUAL' | 'AUTO', string> = {
    MANUAL: styles.manual,
    AUTO: styles.manual,
  };
  return classMap[type] || styles.default;
};

const ActivityTypeBadge: React.FC<{ activityType: string }> = ({ activityType }) => {
  return (
    <div className={`${styles.activity_type_badge} ${getTypeClass(activityType)}`}>
      <span className={styles.activity_type_text}>{toTitleCase(activityType)}</span>
    </div>
  );
};

const CreatorTypeBadge: React.FC<{ activityType: 'MANUAL' | 'AUTO' }> = ({ activityType }) => {
  return (
    <div className={`${styles.activity_type_badge} ${getCreatorTypeClass(activityType)}`}>
      <span className={styles.activity_type_text}>{toTitleCase(activityType)}</span>
    </div>
  );
};

const campaignActivities = [ActivityType.NewCampaignCreated, ActivityType.CampaignUpdated];
const adItemActivities = [ActivityType.NewAdItemAdded, ActivityType.AdItemUpdated];

const clickableActivities = campaignActivities.concat(adItemActivities);

const ActivityCard: React.FC<{
  log: ActivityLogWithVersion;
  onClick?: () => void;
  handleNavigateClick?: () => void;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
}> = ({ log, onClick, handleNavigateClick, isFirstInGroup = false, isLastInGroup = false }) => (
  <div className={styles.activity_card_container}>
    <span className={styles.activity_line_wrap}>
      <span className={`${styles.activity_dot} ${getTypeClass(log.activityType as string)}`} />
      {!isFirstInGroup && <span className={styles.activity_line_upper} />}
      {!isLastInGroup && <span className={styles.activity_line_lower} />}
    </span>

    <div className={styles.activity_card} onClick={onClick}>
      <div className={styles.activity_row}>
        <div className={styles.activity_badges}>
          <ActivityTypeBadge activityType={log.activityType as string} />
          <CreatorTypeBadge activityType={log.userId ? 'MANUAL' : 'AUTO'} />
        </div>
        {clickableActivities.includes(log?.activityType as ActivityType) && !!log.affectedEntity?.id && (
          <div className={styles.id_wrap}>
            <Typography variant="body-semibold">U. ID: {log.affectedEntity?.id ?? ''}</Typography>
            <ExternalIcon
              size={16}
              onClick={e => {
                if (handleNavigateClick) {
                  e.stopPropagation();
                  handleNavigateClick();
                }
              }}
            />
          </div>
        )}
      </div>
      <div className={styles.activity_details}>
        <div className={styles.activity_description}>
          <Typography variant="body-medium">{log?.description?.[0] ?? ''}</Typography>
        </div>
        <div className={styles.activity_meta}>
          <DateTime
            date={log.createdAt as string}
            dateFormat={DATE_FORMAT.HH_MM_A}
            hideTime
            dateStyle={{
              variant: 'body-medium',
              color: carterColors['text-500'],
            }}
          />
          {log?.versionData?.versionString && (
            <>
              <div className={styles.circle_icon} />

              <Typography variant="body-regular" color={carterColors['text-800']}>
                Version {log?.versionData?.versionString}{' '}
                {log?.versionData?.mediaPlan?.status !== 'EXPIRED' ? '(Current)' : ''}
              </Typography>
            </>
          )}
        </div>
      </div>
    </div>
  </div>
);
type ActivityLogWithVersion = UnifiedRecentActivityDocument & {
  versionData?: MediaPlanVersionIdObject | undefined;
};

const MediaActivityLogs: React.FC<MediaActivityLogsProps> = ({
  versionLookup,
  mediaPlanId,
  height,
  parentDashbaord = false,
  title = 'Recent Activity',
  info,
  refetchRef,
  pageSize = 10,
  enableInfiniteLoading = true,
  showAllActivities = false,
}) => {
  const router = useRouter();
  const mediaPlanService = useMemo(() => new UnifiedMediaPlanService(), []);
  const [currentPage, setCurrentPage] = useState(1);
  const [activityLogs, setActivityLogs] = useState<UnifiedRecentActivityDocument[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const loadingTriggerRef = useRef<HTMLDivElement>(null);

  // Create a key that works with or without mediaPlanId
  const baseSwrKey = mediaPlanId ? `media-plan-activity-logs-${mediaPlanId}` : 'general-activity-logs';

  // Determine if we should fetch data
  const shouldFetch = mediaPlanId || showAllActivities;

  const { data, isLoading, error } = useSWR(
    shouldFetch ? baseSwrKey : null,
    () =>
      mediaPlanService.getMediaPlanActivityLogs({
        page: 1,
        pageSize,
        mediaPlanId: mediaPlanId || undefined, // Pass undefined instead of null
      }),
    { shouldRetryOnError: false },
  );

  const groupedActivities = useMemo(() => {
    const groups: Record<string, ActivityLogWithVersion[]> = {};
    activityLogs.forEach((log, index) => {
      if (!log.createdAt) return;
      const date = new Date(log.createdAt);
      // Format like "1 December, 2025" – adjust if needed
      const key = date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      if (!groups[key]) groups[key] = [];

      const mediaPlanId = log?.affectedEntity?.id;
      const versionData = mediaPlanId ? versionLookup?.[mediaPlanId] : undefined;

      const updatedLog = {
        ...log,
        versionData,
      };

      groups[key].push(updatedLog);

      // to add dummy record of new version added
      const nextLog = activityLogs[index + 1];

      const nextVersion = nextLog?.affectedEntity?.id ? versionLookup?.[nextLog.affectedEntity.id] : undefined;

      if (versionData?.versionString && versionData?.versionString !== nextVersion?.versionString) {
        groups[key].push({
          id: `dummy-${versionData.versionString}-${log.id}`,
          activityType: 'NEW_VERSION',
          description: [`New Media plan Version ${versionData.versionString} created.`],
          createdAt: log.createdAt,
          versionData,
        });
      }
    });

    return Object.entries(groups)
      .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
      .map(([date, logs]) => ({ date, logs }));
  }, [activityLogs, versionLookup]);

  // Rest of the component remains the same...
  const loadMoreData = useCallback(
    async (page: number) => {
      if (!shouldFetch) return null;

      try {
        const result = await mediaPlanService.getMediaPlanActivityLogs(
          {
            page,
            pageSize,
            mediaPlanId: mediaPlanId || undefined,
          },
          { silent: parentDashbaord },
        );
        return result;
      } catch (error) {
        console.error('Error loading more data:', error);
        return null;
      }
    },
    [mediaPlanId, pageSize, mediaPlanService, shouldFetch],
  );

  const refetchActivityLogs = useCallback(() => {
    setCurrentPage(1);
    setActivityLogs([]);
    setHasMore(true);
    setIsLoadingMore(false);
    setTotalCount(0);
    setMissedCount(0);
    mutate(baseSwrKey);
  }, [baseSwrKey]);

  useEffect(() => {
    if (refetchRef) {
      refetchRef.current = refetchActivityLogs;
    }
  }, [refetchRef, refetchActivityLogs]);

  useEffect(() => {
    setCurrentPage(1);
    setActivityLogs([]);
    setHasMore(true);
    setIsLoadingMore(false);
    setTotalCount(0);
    setMissedCount(0);
  }, [mediaPlanId, showAllActivities]);

  useEffect(() => {
    if (!data?.content) return;

    const filteredContent = (data.content ?? []).filter(
      (log): log is UnifiedRecentActivityDocument => !!log && !!log.id,
    );

    setActivityLogs(filteredContent);
    setTotalCount(data.totalCount || 0);
    setMissedCount(data.missedCount || 0);
    setHasMore(filteredContent.length >= pageSize && (data.totalCount || 0) > filteredContent.length);
  }, [data, pageSize]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || isLoading) return;

    setIsLoadingMore(true);
    const nextPage = currentPage + 1;

    try {
      const moreData = await loadMoreData(nextPage);

      if (moreData?.content) {
        const filteredContent = (moreData.content ?? []).filter(
          (log): log is UnifiedRecentActivityDocument => !!log && !!log.id,
        );

        setActivityLogs(prev => {
          const existingIds = new Set(prev.map(log => log.id));
          const newLogs = filteredContent.filter(log => !existingIds.has(log.id));
          return [...prev, ...newLogs];
        });

        setCurrentPage(nextPage);

        const totalLoadedAfterThis = activityLogs.length + filteredContent.length;
        setHasMore(filteredContent.length >= pageSize && totalCount > totalLoadedAfterThis);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Failed to load more data:', error);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, isLoading, currentPage, loadMoreData, activityLogs.length, totalCount]);

  useEffect(() => {
    if (!enableInfiniteLoading || !hasMore || isLoading || isLoadingMore || !loadingTriggerRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !isLoadingMore && !isLoading) {
          handleLoadMore();
        }
      },
      { threshold: 0.1, rootMargin: '50px' },
    );

    const currentTrigger = loadingTriggerRef.current;
    observer.observe(currentTrigger);

    return () => {
      if (currentTrigger) {
        observer.unobserve(currentTrigger);
      }
    };
  }, [
    enableInfiniteLoading,
    hasMore,
    isLoading,
    isLoadingMore,
    handleLoadMore,
    currentPage,
    activityLogs.length,
    totalCount,
  ]);

  const markAllAsSeen = useCallback(async () => {
    try {
      await mediaPlanService.markAllActivityLogsAsSeen();
      showAlert({ title: 'All activity logs marked as seen!', variant: 'success' });
      refetchActivityLogs();
    } catch (error) {
      logger.error(error);
      showAlert({ title: 'Failed to mark all activity logs as seen', variant: 'danger' });
    }
  }, [mediaPlanService, refetchActivityLogs]);

  const loadMore = useCallback(() => {
    handleLoadMore();
  }, [handleLoadMore]);

  const handleNavigateClick = (item: UnifiedRecentActivityDocument) => {
    const navigateToId = item.affectedEntity?.id;
    let navigateToPage;
    if (campaignActivities.includes(item.activityType as ActivityType)) {
      navigateToPage = ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE;
    } else if (adItemActivities.includes(item.activityType as ActivityType)) {
      navigateToPage = ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE;
    }

    if (navigateToPage && navigateToId) {
      router.push(`${navigateToPage}/${navigateToId}`);
    }
  };

  // Show message if component is not configured to fetch data
  if (!shouldFetch) {
    return (
      <div className={styles.activity_container}>
        <div className={styles.title}>
          <div className={styles.title_wrapper}>
            <Typography variant="subtitle-semibold">{title}</Typography>
            <Tooltip title={info}>
              <InfoIcon size={16} color={carterColors['text-800']} />
            </Tooltip>
          </div>
        </div>
        <div className={styles.content}>
          <div className={styles.no_activity}>
            <Typography variant="body-regular">
              No media plan selected. Pass a mediaPlanId or set showAllActivities to true.
            </Typography>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.activity_container} style={{ height: height }}>
      <div className={styles.title}>
        <div className={styles.title_wrapper}>
          <Typography variant={parentDashbaord ? 'body-large-semibold' : 'subtitle-semibold'}>{title}</Typography>
          <Tooltip title={info}>
            <InfoIcon size={16} color={carterColors['text-800']} />
          </Tooltip>
        </div>
        {missedCount > 0 && (
          <span className={styles.new_badge} onClick={markAllAsSeen}>
            {missedCount} new
          </span>
        )}
      </div>

      <div className={styles.content}>
        {isLoading && currentPage === 1 && (
          <div className={styles.loading}>
            <Loader2 className={styles.spinner} />
          </div>
        )}

        {error && (
          <div className={styles.error}>
            <Typography variant="body-regular" color={carterColors['red-500']}>
              Failed to load activity logs
            </Typography>
          </div>
        )}

        {!isLoading && !error && activityLogs.length === 0 && (
          <div className={styles.no_activity}>
            <Typography variant="body-regular">No recent activity</Typography>
          </div>
        )}

        {groupedActivities.map(({ date, logs }) => (
          <div key={date} className={styles.activity_group}>
            <div className={styles.date_header}>
              <Typography variant="body-semibold" color={carterColors['text-500']}>
                {date}
              </Typography>
            </div>
            <div className={styles.activities_list}>
              {logs.map((log, index) => (
                <ActivityCard
                  key={log.id}
                  log={log}
                  onClick={missedCount > 0 ? markAllAsSeen : undefined}
                  handleNavigateClick={() => handleNavigateClick(log)}
                  isFirstInGroup={index === 0}
                  isLastInGroup={index === logs.length - 1}
                />
              ))}
            </div>
          </div>
        ))}

        {enableInfiniteLoading && hasMore && activityLogs.length > 0 && (
          <div ref={loadingTriggerRef} className={styles.loading_trigger}>
            {isLoadingMore && (
              <div className={styles.loading_more}>
                <Loader2 className={styles.spinner} />
              </div>
            )}
          </div>
        )}

        {!enableInfiniteLoading && hasMore && activityLogs.length > 0 && (
          <div className={styles.load_more_container}>
            <Button variant="tertiary" onClick={loadMore} disabled={isLoadingMore} className={styles.load_more_button}>
              {isLoadingMore ? (
                <>
                  <Loader2 className={styles.spinner} />
                </>
              ) : (
                'Load More'
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MediaActivityLogs;
