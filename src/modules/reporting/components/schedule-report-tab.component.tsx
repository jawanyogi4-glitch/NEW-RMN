import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { CampaignType, Schedule, SchedulesQueryVariables } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import { AlertCircleIcon } from '@/lib/icons';
import ReportService from '@/services/reports/reports.service';
import { Drawer } from '@/lib/material-ui';
import { colors } from '@/lib/material-ui/theme';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useAlert from '@/contexts/alert/alert.hook';
import useDialog from '@/contexts/dialog/dialog.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import logger from '@/common/logger';
import styles from '../styles/schedule-report-tab.module.scss';
import { getReportTypeFilterOptions, getScheduleReportListColumns } from '../helper/report-list.helper';
import ReportDetailsDrawer from './drawers/report-details-drawer.component';
import ReportScheduleDrawerEdit from './drawers/report-schedule-drawer-edit.component';

const ScheduleReportTab = (props: any) => {
  const { scheduleFrequency, campaignType = CampaignType.Standard, activeTab } = props;
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const { permission } = useUser();
  const { enableYieldManagement } = useFeatureFlag();
  const drawerData = useRef<Schedule>();
  const [drawerType, setDrawerType] = useState<'edit' | 'schedule' | 'delete' | null>(null);
  const reportService = new ReportService();

  const initialFilter = {
    page: 1,
    pageSize: 10,
    sort: '-createdAt',
    filters: { type: 'all' },
  };

  // to reset filter on tab change
  useEffect(() => {
    setFilters(initialFilter);
  }, [activeTab]);

  const [filters, setFilters] = useState<SchedulesQueryVariables>(initialFilter);

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const reportTypeOptions = getReportTypeFilterOptions(permission, { enableYieldManagement, campaignType });

  const handleDrawerClose = () => setDrawerType(null);

  const {
    data,
    isLoading,
    isValidating,
    mutate: scheduleMutate,
  } = useSWR({ key: 'getSchedule', filters, scheduleFrequency, campaignType }, payload => {
    const { filters } = payload.filters;
    return reportService.getSchedules(
      {
        ...payload.filters,
        filters: {
          ...filters,
          scheduleFrequency: payload.scheduleFrequency,
          campaignType: payload.campaignType,
          type: filters?.type === 'all' ? undefined : filters?.type,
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
    showDialog({
      title: 'Delete Schedule?',
      titleProps: {
        icon: <AlertCircleIcon color={colors.red400} />,
      },
      message: 'This action will delete the schedule. Please confirm the action.',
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
          .deleteSchedule(row.id)
          .then(() => {
            showAlert('Schedule deleted successfully', AlertVariant.SUCCESS);
            scheduleMutate();
          })
          .catch((err: Error) => {
            logger.error(err);
          });
      },
      rejectHandler: () => {},
    });
  };

  const columns = getScheduleReportListColumns({
    handleReportDetails,
    handleReportEdit,
    handleScheduleDelete,
    hasReportEditAccess,
  });

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <SearchInput
          placeholder="Search Schedule"
          onSearch={search => {
            setFilters(prev => ({
              ...prev,
              page: 1,
              filters: {
                ...prev.filters,
                search,
              },
            }));
          }}
        />
        <PriorityFilters
          options={reportTypeOptions}
          mode="single"
          placeholder="Report Types"
          initialValue={reportTypeOptions.find(item => item.value === filters.filters?.type)}
          onChange={selected => {
            setFilters(prev => ({
              ...prev,
              page: 1,
              filters: {
                ...prev.filters,
                type: selected?.value ?? 'all',
              },
            }));
          }}
        />
      </div>
      <DataTable
        data={(data?.data?.schedules.content as Schedule[]) ?? []}
        loading={isLoading || isValidating}
        columns={columns}
        pagination={{
          pageNo: Number(filters.page),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.schedules.totalCount),
        }}
        onPaginationChange={(page, pageSize, sort) => {
          setFilters(prev => ({
            ...prev,
            page: Number(page),
            pageSize: Number(pageSize),
            ...(sort.length && {
              sort: `${sort[0].desc ? '-' : '+'}${sort[0].id}`,
            }),
          }));
        }}
      />
      <Drawer open={drawerType === 'schedule'} onClose={handleDrawerClose} anchor="right">
        <ReportDetailsDrawer
          report={drawerData.current as Schedule}
          handleClose={handleDrawerClose}
          handleEdit={() => setDrawerType('edit')}
        />
      </Drawer>
      <Drawer open={drawerType === 'edit'} onClose={handleDrawerClose} anchor="right">
        <ReportScheduleDrawerEdit
          schedule={drawerData.current as Schedule}
          handleClose={handleDrawerClose}
          handleComplete={() => {
            handleDrawerClose();
            scheduleMutate();
          }}
        />
      </Drawer>
    </div>
  );
};

export default ScheduleReportTab;
