import { Button, carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { AdvertiserPerformance } from 'types';
import DashboardService from '@/services/dashboard/dashboard.service';
import { DATE_FORMAT } from '@/common/constants';
import { useDashboardContext } from '../../context/dashboard.context';
import styles from '../../styles/components/widgets/top-advertisers.module.scss';
import { getTopAdvertisersColumns } from '../../helper/dashboard-columns.helper';
import { TopAdvertisersHelper } from '../../helper/top-advertisers.helper';
import AdvertiserChart from '../charts/advertiser-chart.component';

const TopAdvertisers = () => {
  const { dates } = useDashboardContext();
  const [pieActiveButton, setPieActiveButton] = useState<'3' | '5'>('3');
  const dashboardService = useMemo(() => new DashboardService(), []);

  const { data, isLoading, isValidating } = useSWR({ key: 'topAdvertisers', ...dates }, () =>
    dashboardService.getTopAdvertisers(
      {
        filters: {
          dashboardFromDate: dates.startDate.format(DATE_FORMAT.DEFAULT),
          dashboardToDate: dates.endDate.format(DATE_FORMAT.DEFAULT),
        },
      },
      { silent: true },
    ),
  );

  const advertiserList = (data?.dashboardTopAdvertisers as Array<AdvertiserPerformance>) ?? [];
  const topAdvertisers = pieActiveButton === '3' ? advertiserList.slice(0, 3) : advertiserList;

  const { data: chartData, total } = TopAdvertisersHelper.pieChartPlotter(topAdvertisers);

  const columns = getTopAdvertisersColumns({ total });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Top Advertisers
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
      <AdvertiserChart data={chartData} total={total} />
      <DataTable
        loading={isLoading || isValidating}
        data={topAdvertisers as Array<AdvertiserPerformance>}
        columns={columns}
        hidePagination
        enableColumnHiding={false}
        fixedColumns={{ left: 1, right: 0 }}
        skeletonLength={Number(pieActiveButton)}
      />
    </div>
  );
};

export default TopAdvertisers;
