import { ChangeEventHandler, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  SearchField,
  Table,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
} from 'carter-dsl';
import { CampaignType, ReportScheduleFreq, Schedule, SchedulesQueryVariables } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import ReportService from '@/services/reports/reports.service';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../styles/schedule-report-tab.module.scss';
import {
  getReportFilterGroups,
  getReportTypeFilterOptions,
  getScheduleReportListColumns,
  REPORT_TYPE_FILTER_ID,
  showDeleteScheduleDialog,
} from '../helper/report-list.helper';
import ReportDetailsDrawer from './drawers/report-details-drawer.component';
import ReportScheduleDrawerEdit from './drawers/report-schedule-drawer-edit.component';

interface IScheduleReportTab {
  scheduleFrequency: ReportScheduleFreq;
  campaignType?: CampaignType;
}

const INITIAL_FILTERS: SchedulesQueryVariables = {
  page: 1,
  pageSize: 10,
  sort: '-createdAt',
  filters: { type: 'all' },
};

const ScheduleReportTab: React.FC<IScheduleReportTab> = props => {
  const { scheduleFrequency, campaignType = CampaignType.Standard } = props;
  const { permission } = useUser();
  const { enableYieldManagement } = useFeatureFlag();
  const drawerData = useRef<Schedule | null>(null);
  const [drawerType, setDrawerType] = useState<'edit' | 'schedule' | null>(null);
  const [filters, setFilters] = useState<SchedulesQueryVariables>(INITIAL_FILTERS);
  const reportService = useMemo(() => new ReportService(), []);

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const handleDrawerClose = () => setDrawerType(null);

  const {
    data,
    isLoading,
    mutate: scheduleMutate,
  } = useSWR({ key: 'getSchedule', filters, scheduleFrequency, campaignType }, payload => {
    const { filters: scheduleFilters } = payload.filters;
    return reportService.getSchedules(
      {
        ...payload.filters,
        filters: {
          ...scheduleFilters,
          scheduleFrequency: payload.scheduleFrequency,
          campaignType: payload.campaignType,
          type: scheduleFilters?.type === 'all' ? undefined : scheduleFilters?.type,
        },
      },
      { silent: true },
    );
  });

  const handleReportDetails = (row: Schedule) => {
    drawerData.current = row;
    setDrawerType('schedule');
  };

  const handleReportEdit = (row: Schedule) => {
    drawerData.current = row;
    setDrawerType('edit');
  };

  const handleScheduleDelete = (row: Schedule) => {
    showDeleteScheduleDialog({
      schedule: row,
      reportService,
      onSuccess: scheduleMutate,
    });
  };

  const columns = getScheduleReportListColumns({
    handleReportDetails,
    handleReportEdit,
    handleScheduleDelete,
    hasReportEditAccess,
  });

  const filterGroups = useMemo(
    () =>
      getReportFilterGroups({
        reportTypeOptions: getReportTypeFilterOptions(permission, { enableYieldManagement, campaignType }),
      }),
    [permission, enableYieldManagement, campaignType],
  );

  const filterValue = useMemo<TableFilterValue>(() => {
    const value: TableFilterValue = {};
    const type = filters.filters?.type;
    if (type && type !== 'all') {
      value[REPORT_TYPE_FILTER_ID] = [type];
    }
    return value;
  }, [filters.filters?.type]);

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const search = event.target.value.trim();
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: { ...prev.filters, search },
    }));
  };

  const handleFilterChange = (value: TableFilterValue) => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: { ...prev.filters, type: value[REPORT_TYPE_FILTER_ID]?.[0] ?? 'all' },
    }));
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    setFilters(prev => ({
      ...prev,
      page: next.pageNo,
      pageSize: next.pageSize,
      ...(next.sort?.length && {
        sort: `${next.sort[0].desc ? '-' : '+'}${next.sort[0].id}`,
      }),
    }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <SearchField
          className={styles.search_input}
          placeholder="Search Schedule"
          debounceMs={1000}
          onChange={handleSearchChange}
          data-testid="search-report-schedules"
        />
        <TableFilter
          groups={filterGroups}
          value={filterValue}
          onValueChange={handleFilterChange}
          triggerAriaLabel="Schedule filters"
        />
      </div>

      <Table
        columns={columns}
        loading={isLoading}
        data={(data?.data?.schedules.content as Schedule[]) ?? []}
        tableTitle={({ totalCount }) => <Typography>{`Items Found: ${totalCount || '--'}`}</Typography>}
        fallback={{
          title: 'No Schedules Yet',
          description: 'Reports scheduled to run automatically will appear here',
        }}
        pagination={{
          pageNo: Number(filters.page),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.schedules.totalCount),
        }}
        onPaginationChange={handlePaginationChange}
      />

      <ReportDetailsDrawer
        stacked
        open={drawerType === 'schedule'}
        report={drawerData.current}
        handleClose={handleDrawerClose}
        handleEdit={() => setDrawerType('edit')}
      />

      <ReportScheduleDrawerEdit
        open={drawerType === 'edit'}
        schedule={drawerData.current}
        handleClose={handleDrawerClose}
        handleComplete={() => {
          handleDrawerClose();
          scheduleMutate();
        }}
      />
    </div>
  );
};

export default ScheduleReportTab;
