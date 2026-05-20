import { useRouter } from 'next/router';
import { useMemo } from 'react';
import useSWR from 'swr';
import { ColumnToggle, DataTable, SearchInput } from 'shyftlabs-dsl';
import ChangeRequestService from '@/services/change-request/change-request.service';
import { updateMultiQueryParam } from '@/common/helpers';
import { getSortBy } from '@/common/data-table.helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from '../../styles/active-requests/active-req-listing.module.scss';
import { getArchiveRequestListColumns } from '../../helpers/change-request-column.helper';

const ArchiveListing = () => {
  const router = useRouter();
  const changeRequestService = useMemo(() => new ChangeRequestService(), []);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, updateRegularQuery } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search', defaultValue: '' },
    { key: 'requesterId' },
    { key: 'approverId' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const { data: archivedData, isLoading } = useSWR({ key: 'change-request', ...router.query, ...filters }, () => {
    const { pageNo, pageSize, search, requesterId, approverId, sortType, sortBy } = filters;
    return changeRequestService.getArchivedRequests({
      page: Number(pageNo),
      pageSize: Number(pageSize),
      filters: {
        search,
        requesterId,
        approverId,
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

  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const columns = getArchiveRequestListColumns();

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
          totalCount: Number(archivedData?.data?.changeRequests?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        loading={isLoading}
        data={archivedData?.data?.changeRequests?.content ?? []}
        onPaginationChange={handlePaginationChange}
        // fallback={archiveReqFallback}
      />
    </div>
  );
};

export default ArchiveListing;
