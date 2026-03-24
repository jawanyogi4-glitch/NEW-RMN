import { useDashboardContext } from '../context/dashboard.context';
import styles from '../styles/components/publisher-dashboard.module.scss';
import InventoryPerformance from './widgets/inventory-performance.component';
import NetworkPerformance from './widgets/network-performance.component';
import TopAdvertisers from './widgets/top-advertisers.component';
import TopCampaigns from './widgets/top-campaigns.component';
import TopProducts from './widgets/top-products.component';

const PublisherDashboard = () => {
  const { dates } = useDashboardContext();
  return (
    <div className={styles.container}>
      <NetworkPerformance dates={dates} />
      <div className={styles.row_wrapper}>
        <TopAdvertisers />
        <TopProducts />
      </div>
      <InventoryPerformance />
      <TopCampaigns />
    </div>
  );
};

export default PublisherDashboard;
