import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { ColumnToggle, DataTable, SearchInput } from 'shyftlabs-dsl';
import { updateMultiQueryParam } from '@/common/helpers';
import { getSortBy } from '@/common/data-table.helper';
import ChangeRequestService from '@/services/change-request/change-request.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from '../../styles/active-requests/active-req-listing.module.scss';
import { getActiveRequestListColumns } from '../../helpers/change-request-column.helper';

const ActiveReqListing = () => {
  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const changeRequestService = useMemo(() => new ChangeRequestService(), []);

  const { getQueriesForAPI, getRegularQuery, updateRegularQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const columns = getActiveRequestListColumns();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search', defaultValue: '' },
    { key: 'requesterId' },
    { key: 'approverId' },
    { key: 'campaignStatus' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const { data, isLoading } = useSWR({ key: 'change-requests', ...router.query, ...filters }, () => {
    const { pageNo, pageSize, search, requesterId, approverId, campaignStatus, sortType, sortBy } = filters;
    return changeRequestService.getAllChangeRequests({
      page: Number(pageNo),
      pageSize: Number(pageSize),
      filters: {
        search,
        requesterId,
        approverId,
        campaignStatus,
      },
      sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
    });
  });

  const handleFilterChange = (key: string, value: string) => {
    updateMultiQueryParam(
      {
        pageNo: '1',
        [key]: value,
      },
      router,
    );
  };

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0].id,
        sortType: sort?.[0].desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  return (
    <div className={styles.tab_container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            placeholder="Search for Campaigns/Ad-Item/Advertiser"
            autoComplete="off"
            debounceTime={1000}
            width="400px"
            initialValue={getRegularQuery('search')}
            onSearch={target => handleFilterChange('search', target)}
          />
        </div>

        <div className={styles.end_controls}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
        </div>
      </div>
      <DataTable
        columns={columns}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.changeRequests?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        loading={isLoading}
        data={data?.data?.changeRequests?.content ?? []}
        onPaginationChange={handlePaginationChange}
        // fallback={{
        //   description: `${
        //     filters?.search ? '' : 'Change requests will be displayed here once they have been submitted.'
        //   }`,
        //   title: `${filters?.search ? 'No Requests Found' : 'No Requests Yet'}`,
        // }}
      />
    </div>
  );
};

export default ActiveReqListing;
