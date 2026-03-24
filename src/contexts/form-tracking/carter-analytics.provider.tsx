import React, { PropsWithChildren, useMemo } from 'react';
import environments from '@/common/environments';
import CarterAnalyticsService from '@/services/analytics/carter-analytics.service';
import useUser from '../user-data/user-data.hook';

const CarterAnalyticsProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const { user } = useUser();

  // Initialize analytics when user is available
  useMemo(() => {
    if (user && environments.TRACKINGS_ENABLED) {
      CarterAnalyticsService.initialize(user);
    }
  }, [user?.email]);

  return <>{children}</>;
};

export default CarterAnalyticsProvider;
