import React from 'react';
import styles from '../styles/components/advertiser-dashboard.module.scss';
import { useDashboardContext } from '../context/dashboard.context';
import TopCampaigns from './widgets/top-campaigns.component';
import NetworkPerformance from './widgets/network-performance.component';

const AdvertiserDashboard = () => {
  const { dates } = useDashboardContext();
  return (
    <div className={styles.container}>
      <NetworkPerformance dates={dates} />
      <TopCampaigns />
    </div>
  );
};

export default AdvertiserDashboard;
