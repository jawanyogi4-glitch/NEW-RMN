import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { BulkRequest } from 'types';
import {
  Button,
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
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import StorageService from '@/services/storage/storage.service';
import { getSortBy } from '@/common/data-table.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { getBulkRequestColumns } from '../helpers/bulk-request-columns.helper';
import styles from '../styles/campaign-list.module.scss';

const BulkRequestListComponent: React.FC = () => {
  const { enableColumnHiding } = useConfigs();
  const router = useRouter();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const tableRef = useRef<TableRef<BulkRequest>>(null);
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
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

  const filterManager = createFilterManager(
    getFilterQuery,
    getCommonFilterConfigs(['user']),
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [
    () => setSelectedDate({ startDate: null, endDate: null }),
    () => setDateFilterKey(prev => prev + 1),
  ]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.search_row}>
          <div className={styles.search_field_wrap}>
            <SearchField
              placeholder="Search for file name"
              defaultValue={filters.search}
              debounceMs={1000}
              onChange={e => updateRegularQuery({ search: e.target.value.trim() })}
              data-testid="bulk request search input"
            />
          </div>

          <div className={styles.actions_container}>
            <DateRangeFilter key={`date-${dateFilterKey}`} onDateChange={setSelectedDate} withoutUTCConversion />
            {enableColumnHiding && (
              <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
            )}
            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-label="Toggle Filters"
              title="Toggle Filters"
              className={`${styles.filter_button} ${
                isFilterOpen || filterManager.hasAnySelections() ? styles.active : ''
              }`}
            >
              <svg width="15" height="17" viewBox="0 0 24 24" fill="none" stroke="#1A2C8F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"></line>
                <line x1="4" y1="10" x2="4" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12" y2="3"></line>
                <line x1="20" y1="21" x2="20" y2="16"></line>
                <line x1="20" y1="12" x2="20" y2="3"></line>
                <line x1="1" y1="14" x2="7" y2="14"></line>
                <line x1="9" y1="8" x2="15" y2="8"></line>
                <line x1="17" y1="16" x2="23" y2="16"></line>
              </svg>
            </button>
            {filterManager.hasAnySelections() && (
              <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
            )}
          </div>
        </div>

        {(isFilterOpen || filterManager.hasAnySelections()) && (
          <div className={styles.secondary_filters}>
            <UsersDropdown
              dropdownOptions={{
                mode: 'single',
                initialValue: getFilterQuery('owner'),
                onChange: value => updateFilterQuery('owner', value),
              }}
            />
          </div>
        )}
      </div>
      <Table
        ref={tableRef}
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.bulkRequest?.content as BulkRequest[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Found: ${totalCount || '--'}`}</Typography>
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
