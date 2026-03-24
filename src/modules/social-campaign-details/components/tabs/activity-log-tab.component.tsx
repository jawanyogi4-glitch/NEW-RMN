import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { ActivityLog as LogType, Campaign, ActivityType } from 'types';
import useSWR from 'swr';
import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import { getActivityLogColumns } from '@/modules/campaign-details/helper/activity-log.helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { toTitleCase } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from '../../styles/activity-log.module.scss';

interface ActivityLogInterface {
  campaign: Campaign;
}

export const ActivityLogTab: React.FC<ActivityLogInterface> = props => {
  const { campaign } = props;
  const { user } = useUser();
  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  // const activityLogService = useMemo(() => new ActivityLogService(), []);
  const userUnifiedActivityLogsService = useMemo(() => new UnifiedMediaPlanService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'activityTypeId' },
  ] as const);

  const ActivityFilterOptions = [
    ActivityType.AddUnifiedCampaign,
    ActivityType.EditUnifiedCampaign,
    ActivityType.AddUnifiedAdItem,
    ActivityType.EditUnifiedAdItem,
    ActivityType.AddUnifiedCreative,
    ActivityType.EditUnifiedCreative,
    ActivityType.AddMediaPlan,
    ActivityType.EditMediaPlan,
    ActivityType.PublishMediaPlan,
  ].map(item => ({
    label: toTitleCase(item),
    value: item,
  }));

  const { data, isLoading, isValidating } = useSWR(
    {
      key: 'activity-logs',
      filters,
      campaignId: campaign?.id,
      updatedAt: campaign?.updatedAt,
      status: campaign?.status,
    },
    payload => {
      if (payload.campaignId) {
        const { pageNo, pageSize, search, activityTypeId: activityType } = payload.filters;
        return userUnifiedActivityLogsService.getAllUnifiedActivities(
          {
            page: Number(pageNo),
            pageSize: Number(pageSize),
            filters: {
              search,
              campaignIds: [payload.campaignId],
              activityType,
            },
          },
          { silent: true },
        );
      }
      return undefined;
    },
  );

  // Create filter manager
  const filterManager = createFilterManager(
    getFilterQuery,
    [...getCommonFilterConfigs(['user']), { key: 'activityType', mode: 'single' }],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(
    ['tab'],
    {
      pageNo: 1,
      pageSize: 10,
    },
    [],
  );

  const columns = getActivityLogColumns({ userId: user?.id });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for Activities"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            mode="single"
            placeholder="Activity Type"
            fallback="All Activities"
            options={ActivityFilterOptions}
            initialValue={getFilterQuery('activityType')}
            onChange={value => updateFilterQuery('activityType', value)}
          />
        </div>

        <div className={styles.actions}>
          <ColumnToggle
            enableColumnHiding={enableColumnHiding}
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.content as LogType[]) ?? []}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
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
  );
};
