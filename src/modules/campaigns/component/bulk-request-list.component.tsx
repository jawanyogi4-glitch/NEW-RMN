import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { BulkRequest } from 'types';
import {
  SearchField,
  Table,
  TableColumnVisibility,
  Typography,
  type TableRef,
} from 'carter-dsl';
import { useRouter } from 'next/router';
import { Moment } from 'moment';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import StorageService from '@/services/storage/storage.service';
import { getSortBy } from '@/common/data-table.helper';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { getBulkRequestColumns } from '../helpers/bulk-request-columns.helper';
import styles from '../styles/campaign-list.module.scss';

const BulkRequestListComponent: React.FC = () => {
  const { enableColumnHiding } = useConfigs();
  const router = useRouter();
  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();
  const tableRef = useRef<TableRef<BulkRequest>>(null);
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'ownerId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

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

  const { data, isLoading, isValidating } = useSWR({ key: 'BulkRequestListComponent', filters, selectedDate }, payload => {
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

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          placeholder="Search for file name"
          defaultValue={filters.search}
          debounceMs={1000}
          onChange={e => updateRegularQuery({ search: e.target.value.trim() })}
          data-testid="bulk request search input"
        />
        <div className={styles.actions}>
          <DateRangeFilter key={`date-${dateFilterKey}`} onDateChange={setSelectedDate} withoutUTCConversion />
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
        </div>
      </div>
      <Table
        ref={tableRef}
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.bulkRequest?.content as BulkRequest[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Bulk Requests Found: ${totalCount || '--'}`}</Typography>
        )}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.bulkRequest?.totalCount),
          sort: [{ id: filters.sortBy ?? 'name', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={(next) => {
          updateRegularQuery(
            {
              pageNo: next.pageNo,
              pageSize: next.pageSize,
              sortBy: next.sort?.[0]?.id,
              sortType: next.sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
    </div>
  );
};

export default BulkRequestListComponent;
