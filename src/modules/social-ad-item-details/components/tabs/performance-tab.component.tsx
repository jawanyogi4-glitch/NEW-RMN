import React, { useMemo } from 'react';
import useSWR from 'swr';
import { PerformanceTabHelper } from '@/modules/social-campaign-details/helpers/performance-tab.helper';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { DATE_FORMAT } from '@/common/constants';
import PerformanceTabCommonComponent from '@/layouts/details-page-layout/performance-tab-common.component';

interface IPerformanceTabConfiguration {
  socialAdItemId: string;
  filteringDSPChannelCode?: string;
}
const PerformanceTabComponent: React.FC<IPerformanceTabConfiguration> = ({
  socialAdItemId,
  filteringDSPChannelCode,
}) => {
  const socialAdItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { timeZone } = useAccount();
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);

  const {
    data: networkPerformance,
    isLoading: isLoadingPerformance,
    isValidating: isValidatingPerformance,
  } = useSWR({ key: 'social-ad-item-insights', socialAdItemId, filteringDSPChannelCode }, payload => {
    return socialAdItemService.getOffsiteAdSetInsights({
      adItemId: payload.socialAdItemId,
      channelType: payload.filteringDSPChannelCode,
      startDate: last30Days.startDate?.format(DATE_FORMAT.DEFAULT),
      endDate: last30Days.endDate?.format(DATE_FORMAT.DEFAULT),
    });
  });

  const performanceLoading = isLoadingPerformance || isValidatingPerformance;

  const performanceCards = PerformanceTabHelper.getPerformanceCards(networkPerformance, {
    isLoading: performanceLoading,
  });

  return (
    <PerformanceTabCommonComponent
      activeData={networkPerformance}
      performanceLoading={performanceLoading}
      performanceCards={performanceCards}
    />
  );
};

export default PerformanceTabComponent;
