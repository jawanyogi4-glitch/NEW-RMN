import React, { PropsWithChildren, useMemo, useState } from 'react';
import { DateTimeType } from '@/lib/date-time-parser';
import DateService from '@/services/date-service/date.service';
import useAccount from '@/contexts/account/account-data.hook';

type DateRangeType = { startDate: DateTimeType; endDate: DateTimeType };

interface IDashboardContext {
  dates: DateRangeType;
  setDates: (value: DateRangeType) => void;
}

export const DashboardContext = React.createContext<IDashboardContext>({
  dates: { ...new DateService().getDateRange('last_7_days') },
  setDates: () => {},
});

const DashboardProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const { timeZone } = useAccount();

  const [dashboardDates, setDashboardDates] = useState<DateRangeType>({
    ...new DateService().getDateRange('last_7_days', timeZone),
  });

  const contextValue: IDashboardContext = useMemo(
    () => ({
      dates: dashboardDates,
      setDates: setDashboardDates,
    }),
    [dashboardDates],
  );

  return <DashboardContext.Provider value={contextValue}>{children}</DashboardContext.Provider>;
};

export default DashboardProvider;
