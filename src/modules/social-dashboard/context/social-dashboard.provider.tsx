import React, { PropsWithChildren, useMemo, useState } from 'react';
import { DateTimeType } from '@/lib/date-time-parser';
import DateService from '@/services/date-service/date.service';
import useAccount from '@/contexts/account/account-data.hook';

type DateRangeType = { startDate: DateTimeType; endDate: DateTimeType };

interface IDashboardContext {
  dates: DateRangeType;
  setDates: (value: DateRangeType) => void;
  channelFilter: any;
  setChannelFilter: (value: any) => void;
  campaign: any;
  setCampaign: (value: any) => void;
}

export const SocialDashboardContext = React.createContext<IDashboardContext>({
  dates: { ...new DateService().getDateRange('last_7_days') },
  setDates: () => {},
  channelFilter: {},
  setChannelFilter: () => {},
  campaign: {},
  setCampaign: () => {},
});

const SocialDashboardProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const { timeZone } = useAccount();

  const [dashboardDates, setDashboardDates] = useState<DateRangeType>({
    ...new DateService().getDateRange('last_7_days', timeZone),
  });
  const [dashboardChannelFilter, setDashboardChannelFilter] = useState();
  const [dashboardCampaign, setDashboardCampaign] = useState();
  const contextValue: IDashboardContext = useMemo(
    () => ({
      dates: dashboardDates,
      setDates: setDashboardDates,
      channelFilter: dashboardChannelFilter,
      setChannelFilter: setDashboardChannelFilter,
      campaign: dashboardCampaign,
      setCampaign: setDashboardCampaign
    }),
    [dashboardDates, dashboardChannelFilter, dashboardCampaign],
  );

  return <SocialDashboardContext.Provider value={contextValue}>{children}</SocialDashboardContext.Provider>;
};

export default SocialDashboardProvider;
