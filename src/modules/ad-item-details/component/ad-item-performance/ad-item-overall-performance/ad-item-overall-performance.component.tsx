import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { getOverallAdPerformanceData } from '@/modules/ad-item-details/helper/ad-item-performance.helper';
import PerformanceCard from '../performance-card/performance-card.component';
import styles from './ad-item-overall-performance.module.scss';

const AdItemOverallPerformance = () => {
  const { adItem } = useAdItemDetailsView();

  const { metrics } = getOverallAdPerformanceData({ adItem });

  return (
    <div className={styles.container}>
      <div className={styles.cards_wrapper}>
        {metrics.map(perfItem => (
          <PerformanceCard key={perfItem.key} title={perfItem.title as string} value={perfItem.value} />
        ))}
      </div>
    </div>
  );
};

export default AdItemOverallPerformance;
