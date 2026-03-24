import { useMemo } from 'react';
import useSWR from 'swr';
import { carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { DashboardCampaignPerformance } from 'types';
import DashboardService from '@/services/dashboard/dashboard.service';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from '../../styles/components/widgets/top-campaigns.module.scss';
import { getTopCampaignColumns } from '../../helper/dashboard-columns.helper';

const TopCampaigns = () => {
  const { isPublisher } = useUser();
  const dashboardService = useMemo(() => new DashboardService(), []);

  const { data, isLoading, isValidating } = useSWR({ key: 'top-campaigns' }, () =>
    dashboardService.getTopCampaigns({}, { silent: true }),
  );

  const columns = getTopCampaignColumns({ isPublisher });

  return (
    <div className={styles.container}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']} horizontalPadding="8px">
        Ad Campaigns
      </Typography>
      <DataTable
        loading={isLoading || isValidating}
        data={(data?.dashboardTopCampaigns as Array<DashboardCampaignPerformance>) ?? []}
        columns={columns}
        fixedColumns={{ left: 1, right: 0 }}
        hidePagination
        enableColumnHiding={false}
        skeletonLength={5}
      />
    </div>
  );
};

export default TopCampaigns;
