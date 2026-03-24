import React, { useMemo } from 'react';
import useSWR from 'swr';
import { OffsiteTargetingPerformance } from 'types';
import { Typography } from 'shyftlabs-dsl';
import TargetingPerformanceTabCommonComponent from '@/layouts/details-page-layout/targeting-performance-tab-common.component';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../../styles/social-campaign-details.module.scss';

interface ITargetingPerformanceTabConfiguration {
  socialCampaignId: string;
}

const TargetingPerformanceTabComponent: React.FC<ITargetingPerformanceTabConfiguration> = ({ socialCampaignId }) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { timeZone } = useAccount();
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const { data: targetingPerformance } = useSWR({ key: 'campaign-targeting-performance', socialCampaignId }, () => {
    return socialCampaignService.getOffsiteCampaignTargetingPerformance({
      campaignIds: [socialCampaignId],
      startDate: last30Days.startDate?.format(DATE_FORMAT.DEFAULT),
      endDate: last30Days.endDate?.format(DATE_FORMAT.DEFAULT),
    });
  });
  if (!targetingPerformance) {
    return (
      <div className={styles.no_data}>
        <Typography>No Data Found</Typography>
      </div>
    );
  }
  return (
    <TargetingPerformanceTabCommonComponent
      targetingPerformance={targetingPerformance as OffsiteTargetingPerformance}
    />
  );
};

export default TargetingPerformanceTabComponent;
