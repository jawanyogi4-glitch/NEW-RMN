import { Button, carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { useState } from 'react';
import { YieldGroupAdvertisersPerformance } from 'types';
import { getTopAdvertisersColumnsYield } from '../../yield-helpers/yield-table.helpers';
import styles from './top-performing-advertisers.module.scss';

export type YieldTopAdvertisers = {
  params: {
    isLoading: boolean;
    advertisers: YieldGroupAdvertisersPerformance[];
  };
};

const TopYieldAdvertisers = (props: YieldTopAdvertisers) => {
  const [pieActiveButton, setPieActiveButton] = useState<'3' | '5'>('3');
  const { isLoading, advertisers } = props.params;

  const topAdvertisers = pieActiveButton === '3' ? advertisers?.slice(0, 3) : advertisers;

  const columns = getTopAdvertisersColumnsYield();

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Top Performing Advertisers
        </Typography>
        <div className={styles.button_group_container}>
          <Button
            label="Top 3"
            size="small"
            variant={pieActiveButton === '3' ? 'primary' : 'tertiary'}
            data-active={pieActiveButton === '3'}
            onClick={() => setPieActiveButton('3')}
          />
          <Button
            label="Top 5"
            size="small"
            variant={pieActiveButton === '5' ? 'primary' : 'tertiary'}
            data-active={pieActiveButton === '5'}
            onClick={() => setPieActiveButton('5')}
          />
        </div>
      </div>
      <DataTable
        loading={isLoading}
        data={topAdvertisers ?? []}
        enableColumnHiding={false}
        columns={columns as any}
        hidePagination
        fixedColumns={{ left: 1, right: 0 }}
        skeletonLength={Number(pieActiveButton)}
      />
    </div>
  );
};

export default TopYieldAdvertisers;
