import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Table, type TablePaginationState } from 'carter-dsl';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { IAdvertisersDrawerProps } from '@/types/advertiser';
import { advertiserCompositionColumns } from '../../helper/parent-company-list.helper';

const AdvertisersDrawer: React.FC<IAdvertisersDrawerProps> = ({ parentCompany }) => {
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
    () =>
      advertisersService.getAllAdvertisers(
        {
          page: Number(pageFilter.pageNo),
          pageSize: Number(pageFilter.pageSize),
          filters: {
            parentCompanyIds: [parentCompanyId as string],
          },
        },
        { silent: true },
      ),
  );

  const advertisers = data?.data?.advertisers;
  const columns = advertiserCompositionColumns();

  const handlePaginationChange = (next: TablePaginationState) => {
    setPageFilter({ pageNo: next.pageNo, pageSize: next.pageSize });
  };

  return (
    <Table
      columns={columns}
      loading={isLoading}
      tableTitle={`Items Found: ${advertisers?.totalCount ?? 0}`}
      data={advertisers?.content ?? []}
      pagination={{
        pageNo: Number(pageFilter.pageNo),
        pageSize: Number(pageFilter.pageSize),
        totalCount: advertisers?.totalCount ?? 0,
      }}
      onPaginationChange={handlePaginationChange}
    />
  );
};

export default AdvertisersDrawer;
