import React, { useMemo } from 'react';
import useSWR from 'swr';
import { OffsiteTargetingPerformance } from 'types';
import { Typography } from 'shyftlabs-dsl';
import TargetingPerformanceTabCommonComponent from '@/layouts/details-page-layout/targeting-performance-tab-common.component';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../../styles/ad-item-tabs/ad-item-config-tab.module.scss'

interface ITargetingPerformanceTabConfiguration {
  socialAdItemId: string;
}

const TargetingPerformanceTabComponent: React.FC<ITargetingPerformanceTabConfiguration> = ({ socialAdItemId }) => {
  const socialAdItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { timeZone } = useAccount();
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const { data: targetingPerformance } = useSWR({ key: 'aditem-targeting-performance', socialAdItemId }, () => {
    return socialAdItemService.getOffsiteAdSetTargetingPerformance({
      adItemId: socialAdItemId,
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
