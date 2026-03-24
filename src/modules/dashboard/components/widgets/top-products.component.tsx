import { carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ProductPerformance } from 'types';
import DashboardService from '@/services/dashboard/dashboard.service';
import { DATE_FORMAT } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import { SelectList } from '@/types/common';
import AdvertiserDropdown from '@/components/dropdowns/advertiser-dropdown.component';
import { useDashboardContext } from '../../context/dashboard.context';
import styles from '../../styles/components/widgets/top-products.module.scss';
import { getTopProductsColumns } from '../../helper/dashboard-columns.helper';

const TopProducts = () => {
  const dashboardService = useMemo(() => new DashboardService(), []);
  const { dates } = useDashboardContext();
  const { isPublisher } = useUser();
  const [advertiserList, setAdvertiserList] = useState<Array<SelectList>>([]);

  const { data, isLoading, isValidating } = useSWR({ key: 'topProducts', ...dates, advertiserList }, payload =>
    dashboardService.getTopProducts(
      {
        filters: {
          dashboardFromDate: payload.startDate.format(DATE_FORMAT.DEFAULT),
          dashboardToDate: payload.endDate.format(DATE_FORMAT.DEFAULT),
          advertiserIds:
            payload.advertiserList.length > 0 ? payload.advertiserList.map(item => item.value as string) : undefined,
        },
      },
      { silent: true },
    ),
  );

  const columns = getTopProductsColumns();

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Top Products
        </Typography>
        {isPublisher && <AdvertiserDropdown hideIcon mode="multiple" onChange={setAdvertiserList} />}
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        enableColumnHiding={false}
        hidePagination
        fixedColumns={{ left: 0, right: 0 }}
        data={(data?.dashboardTopProducts as Array<ProductPerformance>) ?? []}
      />
    </div>
  );
};

export default TopProducts;
