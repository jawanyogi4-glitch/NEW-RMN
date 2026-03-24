import { Button, carterColors, CarterTabs, CarterTabType, DataTable, Typography } from 'shyftlabs-dsl';
import { useState } from 'react';
import { YieldSspPerformance, YieldGroupPerformance } from 'types';
import { getTopPerformingColumnsYield, getTopSSP } from '../../yield-helpers/yield-table.helpers';
import styles from '../top-performing-advertisers/top-performing-advertisers.module.scss';

export type YieldTopSSPYieldGrp = {
  params: {
    isLoading: boolean;
    topSSP: YieldSspPerformance[];
    topYield: YieldGroupPerformance[];
  };
};
const TopYieldPartners = (props: YieldTopSSPYieldGrp) => {
  const [activeTab, setActiveTab] = useState('Top Performing Yield partners/SSP'.toLowerCase());
  const [pieActiveButton, setPieActiveButton] = useState<'3' | '5'>('3');
  const { isLoading, topSSP, topYield } = props.params;

  const topSSPs = (pieActiveButton === '3' ? topSSP?.slice(0, 3) : topSSP) ?? [];
  const topYieldPartners = (pieActiveButton === '3' ? topYield?.slice(0, 3) : topYield) ?? [];

  const columns = getTopPerformingColumnsYield();
  const columnsSSP = getTopSSP();

  const yieldTabsPartners: CarterTabType[] = [
    {
      title: 'Top Performing Yield partners/SSP',
      component: () => (
        <DataTable
          loading={isLoading}
          data={topSSPs as any}
          columns={columnsSSP}
          hidePagination
          enableColumnHiding={false}
          fixedColumns={{ left: 1, right: 0 }}
          skeletonLength={Number(pieActiveButton)}
        />
      ),
    },
    {
      title: 'Top Performing Yield Groups',
      component: () => (
        <DataTable
          loading={isLoading}
          data={topYieldPartners as any}
          columns={columns}
          hidePagination
          enableColumnHiding={false}
          fixedColumns={{ left: 1, right: 0 }}
          skeletonLength={Number(pieActiveButton)}
        />
      ),
    },
  ];
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Top Performing Yield Partners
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
      <CarterTabs tabs={yieldTabsPartners} activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
};

export default TopYieldPartners;
