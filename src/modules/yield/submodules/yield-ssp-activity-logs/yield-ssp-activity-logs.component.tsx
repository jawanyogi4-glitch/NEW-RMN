import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo } from 'react';
import { ActivityType } from 'types';
import ActivityLogService from '@/services/activity-logs/activity-logs.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useUser from '@/contexts/user-data/user-data.hook';
import { getYieldSSPActivityLogsColumn } from '../../yield-helpers/yield-ssp-activity-logs.helper';
import styles from './yield-ssp-activity-logs.module.scss';

interface IYieldSSPActivityLog {
  id: string;
  idKey: 'yieldGroupIds' | 'sspIds';
  filterOptions: Array<{ label: string; value: ActivityType }>;
}

const YieldSSPActivityLog: React.FC<IYieldSSPActivityLog> = props => {
  const { id, idKey, filterOptions = [] } = props;
  const { user } = useUser();
  const { getFilterQuery, updateFilterQuery, updateRegularQuery, getQueriesForAPI } = useQueryHelper();
  const activityLogService = useMemo(() => new ActivityLogService(), []);
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'activityTypeId' },
  ] as const);

  const { data, isLoading, isValidating } = useSWR(
    {
      key: 'activity-logs-for-yield-ssp',
      filters,
      id,
      idKey,
    },
    payload => {
      const { pageNo, pageSize, search, activityTypeId: activityType } = payload.filters;
      return activityLogService.getAllActivities(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            activityType,
            [payload.idKey]: payload.id ? [payload.id] : undefined,
          },
        },
        { silent: true },
      );
    },
  );

  const columns = getYieldSSPActivityLogsColumn({ userId: user?.id });

  return (
    <div className={styles.container}>
      <div className={styles.container}>
        <div className={styles.header_container}>
          <div className={styles.filters_container}>
            <SearchInput
              placeholder="Search for Users or Activities"
              initialValue={filters.search}
              onSearch={search => updateRegularQuery({ search })}
            />
            <PriorityFilters
              mode="single"
              placeholder="Activity Type"
              fallback="All Activities"
              options={filterOptions}
              initialValue={getFilterQuery('activityType')}
              onChange={value => updateFilterQuery('activityType', value)}
            />
          </div>

          <ColumnToggle
            enableColumnHiding={enableColumnHiding}
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
        </div>
        <DataTable
          loading={isLoading || isValidating}
          columns={columns}
          data={data?.activityLogs.content ?? []}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
          enableColumnHiding={enableColumnHiding}
          pagination={{
            pageNo: Number(filters.pageNo),
            pageSize: Number(filters.pageSize),
            totalCount: Number(data?.activityLogs?.totalCount),
          }}
          onPaginationChange={(pageNo, pageSize) => {
            updateRegularQuery(
              {
                pageNo,
                pageSize,
              },
              { resetPage: false },
            );
          }}
        />
      </div>
    </div>
  );
};

export default YieldSSPActivityLog;
