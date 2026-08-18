import React, { ChangeEventHandler, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Button,
  dismissSnackbar,
  SearchField,
  showSnackbar,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import useSWR from 'swr';
import { CampaignType, Report } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import { CalendarIcon } from '@/lib/icons';
import { useQueryHelper } from '@/common/query-helper.hook';
import ReportService from '@/services/reports/reports.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { triggerDownloadByURL } from '@/common/helpers';
import { getSortBy } from '@/common/data-table.helper';
import ROUTES from '@/common/routes';
import logger from '@/common/logger';
import {
  getReportFilterGroups,
  getReportFilterUpdates,
  getReportFilterValue,
  getReportListColumns,
  getReportTypeFilterOptions,
  showDeleteReportDialog,
} from '../../helper/report-list.helper';
import ReportScheduleDrawer from '../drawers/report-schedule-drawer.component';
import ReportDetailsDrawer from '../drawers/report-details-drawer.component';
import styles from '../../styles/report-list.module.scss';

interface ReportsTabProps {
  campaignType?: CampaignType;
}

const ReportsTab: React.FC<ReportsTabProps> = props => {
  const campaignType = props.campaignType ?? CampaignType.Standard;
  const router = useRouter();
  const { permission } = useUser();
  const { enableYieldManagement } = useFeatureFlag();
  const { enableColumnHiding } = useConfigs();
  const tableRef = useRef<TableRef<Report>>(null);
  const drawerDetails = useRef<Report | null>(null);
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const reportService = useMemo(() => new ReportService(), []);
  const [drawerType, setDrawerType] = useState<'details' | 'schedule' | null>(null);

  const isOffsite = campaignType === CampaignType.Offsite;
  const prefix = isOffsite ? 'offsite' : 'onsite';

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'typeId', defaultValue: 'all' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const { data, isLoading, mutate } = useSWR(
    { key: `${prefix}-report-list`, filters, campaignType },
    payload => {
      const { pageNo, pageSize, search, typeId: type, sortBy, sortType } = payload.filters;
      return reportService.getReports(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
          reportFilters: {
            search,
            campaignType: payload.campaignType,
            ...(type !== 'all' && { type }),
          },
        },
        { silent: true },
      );
    },
    {
      refreshInterval: 10000,
    },
  );

  const handleDownloadReport = async (id: string) => {
    const progressSnackbarId = showSnackbar({ message: 'Download is in progress...', type: 'neutral' });
    try {
      const reportResponse = await reportService.downloadCsv(id);
      if (reportResponse.errors?.length) {
        showSnackbar({
          message: reportResponse.errors[0].message || 'Download failed. Please try again.',
          type: 'error',
        });
        return;
      }
      if (!reportResponse.data?.generateCsvFileUrl) {
        showSnackbar({ message: 'Your report is being prepared. Please try again soon', type: 'error' });
        return;
      }
      await triggerDownloadByURL(reportResponse.data.generateCsvFileUrl);
      showSnackbar({
        message: 'Downloaded Successfully',
        type: 'success',
        testId: 'reporting-download-success-message',
      });
    } catch (error) {
      logger.error(error);
      showSnackbar({
        message: error instanceof Error ? error.message : 'Download failed. Please try again.',
        type: 'error',
      });
    } finally {
      dismissSnackbar(progressSnackbarId);
    }
  };

  const handleReportDetails = (drawerData: Report) => {
    drawerDetails.current = drawerData;
    setDrawerType('details');
  };

  const handleDeleteReport = (reportId: string) => {
    showDeleteReportDialog({
      reportId,
      isOffsite,
      reportService,
      onSuccess: mutate,
    });
  };

  const handleEditReport = (reportId: string) => {
    router.push(`${ROUTES.REPORT.EDIT}/${reportId}`);
  };

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const columns = getReportListColumns({
    handleDownloadReport,
    handleReportDetails,
    handleDeleteReport,
    handleEditReport,
    hasReportEditAccess,
  });

  const filterGroups = useMemo(
    () =>
      getReportFilterGroups({
        reportTypeOptions: getReportTypeFilterOptions(permission, { enableYieldManagement, campaignType }),
      }),
    [permission, enableYieldManagement, campaignType],
  );

  const filterValue = useMemo(() => getReportFilterValue({ getFilterQuery }), [getFilterQuery]);

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const search = event.target.value.trim();
    if (search === (getRegularQuery('search') || '')) return;
    updateRegularQuery({ search });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getReportFilterUpdates({ value }));
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'createdAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const handleDrawerClose = () => setDrawerType(null);

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          placeholder="Search reports"
          defaultValue={getRegularQuery('search')}
          debounceMs={1000}
          onChange={handleSearchChange}
          data-testid={`search-${prefix}-reports`}
        />
        <div className={styles.actions}>
          <Button
            variant="secondary"
            size="medium"
            startIcon={<CalendarIcon />}
            onClick={() => setDrawerType('schedule')}
            data-testid={`${prefix}-view-schedules-button`}
          >
            View Schedules
          </Button>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Report filters"
          />
        </div>
      </div>

      <Table
        ref={tableRef}
        columns={columns}
        loading={isLoading}
        data={(data?.data?.reports.content as Report[]) ?? []}
        tableTitle={({ totalCount }) => <Typography>{`Items Found: ${totalCount || '--'}`}</Typography>}
        fixedColumns={{ right: 2 }}
        fallback={{
          title: `No ${isOffsite ? 'Unified' : 'Onsite'} Reports Yet`,
          description: 'Click "New Report" to get started',
        }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.reports?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={handlePaginationChange}
      />

      <ReportDetailsDrawer
        open={drawerType === 'details'}
        report={drawerDetails.current}
        handleClose={handleDrawerClose}
        handleEdit={() => handleEditReport(drawerDetails.current?.id as string)}
      />

      <ReportScheduleDrawer
        open={drawerType === 'schedule'}
        handleClose={handleDrawerClose}
        campaignType={campaignType}
      />
    </div>
  );
};

export default ReportsTab;
