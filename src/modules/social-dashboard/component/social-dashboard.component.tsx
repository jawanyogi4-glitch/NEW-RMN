import { useMemo, useState } from 'react';
import useSWR from 'swr';
import UnifiedDashboardService from '@/services/unified-dashboard/unified-dashboard.service';
import { DATE_FORMAT } from '@/common/constants';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { useDashboardContext } from '@/modules/dashboard/context/dashboard.context';
import MediaActivityLogs from '@/modules/social-campaign-publish/components/media-activity-logs/media-plan-activity-logs.component';
import styles from '../styles/social-dashboard.module.scss';
import InfoSectionComponent from '../widgets/info-section.component';
import { ChannelMetricsComponent } from './channel-metrics/channel-metrics.component';
import { OffsiteAdRevenueSpendComponent } from './ad-revenue/offsite-ad-revenue-spend.component';
import { OffsiteCampaignPerformanceChannelComponent } from './offsite-campaign-performance-channel/offsite-campaign-performance-channel.component';
import { RequiresAttentionComponent } from './requires-attention/requires-attention.component';

const SocialDashboardComponent = () => {
  const [compRef1, setCompRef1] = useState<HTMLDivElement>();
  const [compRef2, setCompRef2] = useState<HTMLDivElement>();
  const { dates } = useDashboardContext();
  const socialDashboardService = useMemo(() => new UnifiedDashboardService(), []);
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const {
    data: networkPerformance,
    isLoading: isLoadingPerformance,
    isValidating: isValidatingPerformance,
  } = useSWR({ key: 'social-campaign-insights', ...dates }, payload => {
    return socialCampaignService.getUnifiedCampaignInsights(
      {
        startDate: payload.startDate?.format(DATE_FORMAT.DEFAULT),
        endDate: payload.endDate?.format(DATE_FORMAT.DEFAULT),
      },
      { silent: true },
    );
  });

  const { data: crossPlatformChannelPerformance } = useSWR(
    { key: 'social-dashboard-cross-channel', ...dates },
    payload => {
      return socialDashboardService.CrossPlatformChannelPerformance(
        {
          startDate: payload.startDate?.format(DATE_FORMAT.DEFAULT),
          endDate: payload.endDate?.format(DATE_FORMAT.DEFAULT),
        },
        { silent: true },
      );
    },
  );

  const performanceLoading = isLoadingPerformance || isValidatingPerformance;
  return (
    <div className={styles.container}>
      <InfoSectionComponent networkPerformance={networkPerformance} isLoadingPerformance={performanceLoading} />
      <div className={styles.metrics}>
        <OffsiteAdRevenueSpendComponent
          startDate={dates.startDate}
          endDate={dates.endDate}
          networkPerformance={networkPerformance?.data}
        />
        <ChannelMetricsComponent
          startDate={dates.startDate}
          endDate={dates.endDate}
          crossPlatformChannelPerformance={crossPlatformChannelPerformance}
          byChannel={false}
        />
      </div>
      <div className={styles.metrics}>
        <div className={styles.offsite_campaign_performance_channel_container}>
          <OffsiteCampaignPerformanceChannelComponent
            startDate={dates.startDate}
            endDate={dates.endDate}
            byChannel={false}
            compRef={setCompRef1}
            componentId="overall-performance"
          />
          <OffsiteCampaignPerformanceChannelComponent
            startDate={dates.startDate}
            endDate={dates.endDate}
            byChannel={true}
            compRef={setCompRef2}
            componentId="channel-performance"
          />
        </div>
        <div className={styles.activity_container}>
          <MediaActivityLogs
            parentDashbaord={true}
            height={(compRef1?.clientHeight || 0) + (compRef2?.clientHeight || 0) + 16}
            title="Campaign Updates"
            showAllActivities={true}
            pageSize={10}
            info="This section provides a timeline of key changes and optimisations made across your campaigns."
          />
        </div>
      </div>
      <RequiresAttentionComponent
        startDate={dates.startDate}
        endDate={dates.endDate}
        status="good"
        message="Everything Looks Good! No Issues Found."
      />
    </div>
  );
};

export default SocialDashboardComponent;
