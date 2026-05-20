import { useMemo } from 'react';
import useSWR from 'swr';
import { BulkRequest } from 'types';
import { SearchInput, ColumnToggle, DataTable } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import StorageService from '@/services/storage/storage.service';
import { getSortBy } from '@/common/data-table.helper';
import { getBulkRequestColumns } from '../helpers/bulk-request-columns.helper';
import styles from '../styles/campaign-list.module.scss';

const BulkRequestListComponent: React.FC = () => {
  const { enableColumnHiding } = useConfigs();
  const router = useRouter();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'ownerId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const { data, isLoading, isValidating } = useSWR({ key: 'BulkRequestListComponent', filters }, payload => {
    const { pageNo, pageSize, ownerId, search, sortType, sortBy } = payload.filters;
    return bulkCampaignService.bulkRequest(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          search,
          ownerId,
        },
      },
      { silent: true },
    );
  });

  const onViewClick = (bulkRequest: BulkRequest) => {
    const storageService = new StorageService();
    const jobId = storageService.getStorage('JOB_ID');
    bulkRequest?.jobId === Number(jobId) && storageService.removeStorage('JOB_ID');
    router.push({
      pathname: `${ROUTES.CAMPAIGN.BULK_REQUEST}/${bulkRequest.id}`,
    });
  };

  const columns = getBulkRequestColumns({
    onViewClick,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for file name"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
            data-testid="bulk request search input"
          />
          <UsersDropdown
            dropdownOptions={{
              mode: 'single',
              initialValue: getFilterQuery('owner'),
              onChange: value => updateFilterQuery('owner', value),
            }}
          />
        </div>
        <div className={styles.actions_container}>
          <ColumnToggle
            enableColumnHiding={enableColumnHiding}
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.bulkRequest?.content as BulkRequest[]) ?? []}
        fixedColumns={{ left: 1, right: 1 }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.bulkRequest?.totalCount),
          sort: [{ id: filters.sortBy ?? 'name', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0]?.id,
              sortType: sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
    </div>
  );
};

export default BulkRequestListComponent;
