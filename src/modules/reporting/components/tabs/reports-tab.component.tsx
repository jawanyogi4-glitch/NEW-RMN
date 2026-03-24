import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { CampaignType, Report } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import { CalendarIcon, AlertCircleIcon } from '@/lib/icons';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import { Drawer } from '@/lib/material-ui';
import ReportService from '@/services/reports/reports.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { colors } from '@/lib/material-ui/theme';
import useDialog from '@/contexts/dialog/dialog.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { getAppBaseUrl, triggerDownloadByURL } from '@/common/helpers';
import { removeAlert, showAlert, showLoader } from '@/redux/actions';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import ROUTES from '@/common/routes';
import logger from '@/common/logger';
import { getReportListColumns, getReportTypeFilterOptions } from '../../helper/report-list.helper';
import ReportScheduleDrawer from '../drawers/report-schedule-drawer.component';
import ReportDetailsDrawer from '../drawers/report-details-drawer.component';
import styles from '../../styles/report-list.module.scss';

interface ReportsTabProps {
  campaignType?: CampaignType;
}

const ReportsTab: React.FC<ReportsTabProps> = props => {
  // CarterTabs passes additionalData as props
  const campaignType = props.campaignType || CampaignType.Standard;
  const router = useRouter();
  const { permission } = useUser();
  const { showDialog } = useDialog();
  const { enableYieldManagement } = useFeatureFlag();
  const { enableColumnHiding } = useConfigs();
  const drawerDetails = useRef<Report | null>(null);
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateFilterQuery, updateRegularQuery } = useQueryHelper();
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
  ]);

  const { data, isLoading, mutate } = useSWR(
    { key: `${prefix}-report-list`, filters, campaignType },
    payload => {
      const { pageNo, pageSize, search, typeId: type, sortBy, sortType } = payload.filters;
      return reportService.getReports(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: `${sortType}${sortBy}`,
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
    const DOWNLOAD_PROGRESS_ALERT_ID = 'download-progress-alert';
    try {
      showAlert({ title: 'Download is in progress...', variant: 'info', id: DOWNLOAD_PROGRESS_ALERT_ID });
      const reportResponse = await reportService.downloadCsv(id);
      if (!reportResponse.data?.generateCsvFileUrl) {
        removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
        showAlert({ title: 'Your report is being prepared. Please try again soon', variant: 'danger' });
        return;
      }
      const isCsv = reportResponse.data.generateCsvFileUrl.includes('.csv');
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      if (isCsv && isSafari) {
        showLoader(true);

        const downloadUrl = `${getAppBaseUrl() || ''}/api/download-csv-safari/${id}`;
        const response = await fetch(downloadUrl);

        if (!response.ok) {
          const errorData = await response.json();
          showLoader(false);
          removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
          showAlert({ title: errorData.error || 'Download failed. Please try again.', variant: 'danger' });
          return;
        }

        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('text/csv')) {
          showLoader(false);
          removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
          showAlert({
            title: 'Report generation failed. The file is not a valid CSV format. Please try again or contact support.',
            variant: 'danger',
          });
          return;
        }

        const csvContent = await response.text();

        // Validate CSV content
        if (
          csvContent.trim().startsWith('<!DOCTYPE html') ||
          csvContent.trim().startsWith('<html') ||
          csvContent.includes('<style') ||
          csvContent.includes('<script')
        ) {
          showLoader(false);
          removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
          showAlert({
            title:
              'Report generation failed. The CSV file contains invalid content. Please try again or contact support.',
            variant: 'danger',
          });
          return;
        }

        if (!csvContent.includes(',') && !csvContent.includes('\n')) {
          showLoader(false);
          removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
          showAlert({
            title:
              'Report generation failed. The file does not contain valid CSV data. Please try again or contact support.',
            variant: 'danger',
          });
          return;
        }

        // Extract filename from Content-Disposition header
        const contentDisposition = response.headers.get('content-disposition');
        let filename = 'report.csv';

        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
        }

        // Create a Blob from the CSV content and use blob URL for download
        // This ensures Safari downloads instead of opening in a new tab
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        // Clean up the blob URL after download
        window.URL.revokeObjectURL(blobUrl);
        showLoader(false);
        removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
        showAlert({
          title: 'Downloaded Successfully',
          variant: 'success',
          testId: 'reporting-download-success-message',
        });
      } else {
        triggerDownloadByURL(reportResponse.data.generateCsvFileUrl);
        removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
        showAlert({
          title: 'Downloaded Successfully',
          variant: 'success',
          testId: 'reporting-download-success-message',
        });
        return;
      }
    } catch (error) {
      console.error('Download failed:', error);
      removeAlert(DOWNLOAD_PROGRESS_ALERT_ID);
      showAlert({ title: 'Download failed. Please try again.', variant: 'danger' });
    }
  };

  const handleReportDetails = (drawerData: Report) => {
    drawerDetails.current = drawerData;
    setDrawerType('details');
  };

  const handleDeleteReport = (reportId: string) => {
    showDialog({
      title: `Delete ${isOffsite ? 'Offsite' : 'Onsite'} Report?`,
      titleProps: {
        icon: <AlertCircleIcon color={colors.red400} />,
      },
      message: 'This action will delete the report. Please confirm the action.',
      confirmBtnProps: {
        text: 'Yes, Delete',
        color: 'error',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: async () => {
        await reportService
          .deleteReport(reportId)
          .then(() => {
            showAlert({ title: 'Report deleted successfully', variant: 'success' });
            mutate();
          })
          .catch((err: Error) => {
            logger.error(err);
          });
      },
      rejectHandler: () => {},
      testId: `${prefix}-report-delete-dialog`,
    });
  };

  const handleEditReport = (reportId: string) => {
    router.push(`${ROUTES.REPORT.EDIT}/${reportId}`);
  };

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const reportTypeOptions = getReportTypeFilterOptions(permission, { enableYieldManagement, campaignType });

  const filterManager = createFilterManager(
    getFilterQuery,
    [{ key: 'type', mode: 'single' }],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const columns = getReportListColumns({
    handleDownloadReport,
    handleReportDetails,
    handleDeleteReport,
    handleEditReport,
    hasReportEditAccess,
  });

  const handleDrawerClose = () => setDrawerType(null);

  return (
    <div className={styles.tab_content}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key={`${prefix}-search-${router.asPath}`}
            placeholder={`Search ${isOffsite ? 'Offsite' : 'Onsite'} Reports`}
            initialValue={getRegularQuery('search')}
            onSearch={search => updateRegularQuery({ search })}
            data-testid={`search-${prefix}-reports`}
          />
          <PriorityFilters
            key={`${prefix}-type-${router.asPath}`}
            options={reportTypeOptions}
            mode="single"
            placeholder="Report Types"
            initialValue={getFilterQuery('type')}
            onChange={selected => updateFilterQuery('type', selected)}
          />
        </div>
        <div className={styles.actions_container}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
          <Button
            label="View Schedules"
            variant="tertiary"
            onClick={() => setDrawerType('schedule')}
            icon={<CalendarIcon />}
            iconPosition="left"
          />
        </div>
      </div>
      <DataTable
        columns={columns}
        loading={isLoading}
        columnVisibility={columnVisibility}
        // fallback={{
        //   title: `No ${isOffsite ? 'Offsite' : 'Onsite'} Reports Yet`,
        //   description: 'Click "+ New Report" to get started',
        // }}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.reports?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        data={(data?.data?.reports.content as Report[]) ?? []}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0].id,
              sortType: sort?.[0].desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />

      <Drawer open={drawerType === 'details'} anchor="right" onClose={handleDrawerClose}>
        <ReportDetailsDrawer
          report={drawerDetails.current as Report}
          handleClose={handleDrawerClose}
          handleEdit={() => handleEditReport(drawerDetails.current?.id as string)}
        />
      </Drawer>

      <Drawer open={drawerType === 'schedule'} anchor="right" onClose={handleDrawerClose}>
        <ReportScheduleDrawer handleClose={handleDrawerClose} campaignType={campaignType} />
      </Drawer>
    </div>
  );
};

export default ReportsTab;
