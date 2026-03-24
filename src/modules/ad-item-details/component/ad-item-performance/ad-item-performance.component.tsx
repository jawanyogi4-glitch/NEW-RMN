import { carterColors, Typography } from 'shyftlabs-dsl';
import { AdItemType } from 'types';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { useAdItemDetailsView } from '../../context/ad-item-details-view.context';
import styles from './ad-item-performance.module.scss';
import AdItemVideoPerformance from './ad-item-video-performance/ad-item-video-performance.component';
import AdItemOverallPerformance from './ad-item-overall-performance/ad-item-overall-performance.component';

const AdItemPerformance = () => {
  const { showVideoPerformance: isVideoPerformanceVisible } = useFeatureFlag();
  const { adItem } = useAdItemDetailsView();
  return (
    <div className={styles.container}>
      <Typography variant="h3-semibold" color={carterColors['text-900']}>
        Overall Performance
      </Typography>
      <AdItemOverallPerformance />
      {isVideoPerformanceVisible && adItem?.type === AdItemType.Video && <AdItemVideoPerformance />}
    </div>
  );
};

export default AdItemPerformance;
