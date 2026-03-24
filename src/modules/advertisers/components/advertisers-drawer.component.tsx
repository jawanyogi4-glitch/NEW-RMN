import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { DataTable, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { IAdvertisersDrawerProps } from '@/types/advertiser';
import styles from '../styles/users-drawer.module.scss';
import { advertiserCompositionColumns } from '../helpers/parent-company-column.helper';

const AdvertisersDrawer: React.FC<IAdvertisersDrawerProps> = props => {
  const { handleClose, parentCompany } = props;
  const advertisersService = useMemo(() => new AdvertiserService(), []);
  const parentCompanyId = parentCompany.id;
  const [pageFilter, setPageFilter] = useState({
    pageNo: 1,
    pageSize: 10,
  });

  const { data, isLoading } = useSWR(
    {
      key: 'getAllAdvertisersList',
      ...pageFilter,
      ...parentCompany,
    },
    () => {
      return advertisersService.getAllAdvertisers(
        {
          page: Number(pageFilter.pageNo),
          pageSize: Number(pageFilter.pageSize),
          filters: {
            parentCompanyIds: [parentCompanyId as string],
          },
        },
        { silent: true },
      );
    },
  );

  const advertisers = data?.data?.advertisers;
  const columns = advertiserCompositionColumns();
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="subtitle-semibold">Linked Advertisers</Typography>
        <CloseIcon onClick={handleClose} />
      </div>
      <div className={styles.body_field}>
        <div className={styles.advertiser_field}>
          <label>Parent Company</label>
          <Typography>{parentCompany.name}</Typography>
        </div>
        <DataTable
          columns={columns}
          loading={isLoading}
          data={advertisers?.content ?? []}
          pagination={{
            pageNo: Number(pageFilter.pageNo),
            pageSize: Number(pageFilter.pageSize),
            totalCount: advertisers?.totalCount ?? 0,
          }}
          onPaginationChange={(pageNo: number, pageSize: number) => {
            setPageFilter({ pageNo, pageSize });
          }}
        />
      </div>
    </div>
  );
};

export default AdvertisersDrawer;
