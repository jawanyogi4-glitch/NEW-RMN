import React from 'react';
import NoDataGif from '@/assets/animation/noData.gif';
import styles from './notdata.module.scss';

const NoDataPlaceholder = ({ width = 100, height = 100 }: { width?: number; height?: number }) => {
  return (
    <div className={styles.no_data_placeholder}>
      <img src={NoDataGif.src} alt="No Data" width={width} height={height} />
    </div>
  );
};

export default NoDataPlaceholder;
