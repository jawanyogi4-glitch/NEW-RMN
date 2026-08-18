import capitalize from 'lodash/capitalize';
import {
  Badge,
  Button,
  Chip,
  ColumnDef,
  createColumnHelper,
  MoreMenu,
  showSnackbar,
  Tooltip,
  Typography,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import {
  AdItem,
  AdSlot,
  Advertiser,
  BackgroundJobStatusType,
  Campaign,
  CampaignType,
  Creative,
  Maybe,
  ParentCompany,
  Report,
  ReportScheduleFreq,
  ReportType,
  Schedule,
  SupplySidePlatform,
  UnifiedAdItemProjection,
  UnifiedCampaign,
  UnifiedCreativeProjection,
  UserAdvanced,
  Wallet,
} from 'types';
import { convertToTitleCase, getChronJobStatusLabel } from '@/common/helpers';
import {
  CAMPAIGN_LEVEL_REPORT_OPTIONS,
  COMPREHENSIVE_LEVEL_REPORT_OPTIONS,
  getTimeFrequencyLabel,
  REPORT_TYPE_OPTIONS,
} from '@/common/picker-options';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { UserPermissionType } from '@/types/users';
import { DATE_FORMAT } from '@/common/constants';
import { DownloadIcon } from '@/lib/icons';
import { SelectOption } from '@/types/common';
import ReportService from '@/services/reports/reports.service';
import logger from '@/common/logger';
import { showCarterDialog } from '@/redux/actions';
import styles from '../styles/report-list.module.scss';
import {
  CAMPAIGN_METRIC_OPTIONS,
  CREATIVE_METRIC_OPTIONS,
  INVENTORY_KEYWORD_METRIC_OPTIONS,
  INVENTORY_METRIC_OPTIONS,
  SHARE_OF_VOICE_METRIC_OPTIONS,
  UNIFIED_CAMPAIGN_METRIC_OPTIONS,
} from '../constants/reportingConstants';

export const REPORT_TYPE_FILTER_ID = 'type';
export const REPORT_TYPE_QUERY_KEY = 'typeId';

const offsiteCampaignType = [
  { label: 'All Report Types', value: 'all' },
  { label: 'Channel Level Performance', value: ReportType.ChannelLevelAdItem },
  { label: 'Unified Campaign', value: ReportType.UnifiedCampaign },
  { label: 'Unified Ad Item', value: ReportType.UnifiedAdItem },
  { label: 'Unified Creative', value: ReportType.UnifiedCreative },
  // { label: 'Campaign Level Daily Report (Carter Channel)', value: ReportType.CarterCampaignLevel },
  // { label: 'Ad Item Level Daily Report (Carter Channel)', value: ReportType.CarterAdItemLevel },
  // { label: 'Creative Level Daily Report (Carter Channel)', value: ReportType.CarterCreativeLevel },
  // { label: 'Deal ID Report (Carter Channel)', value: ReportType.Deal },
];

const allReportTypes = [...offsiteCampaignType, ...COMPREHENSIVE_LEVEL_REPORT_OPTIONS];

export const getReportTypeLabel = (value?: Maybe<ReportType>) => {
  return allReportTypes.find(item => item.value === value)?.label || convertToTitleCase(value || '--');
};

export const getReportTypeFilterOptions = (
  userPermission?: UserPermissionType,
  config: Partial<{ enableYieldManagement: boolean; campaignType?: CampaignType }> = {
    enableYieldManagement: false,
  },
) => {
  if (config.campaignType === CampaignType.Offsite) {
    return offsiteCampaignType;
  }

  let reportOptions = REPORT_TYPE_OPTIONS;
  if (userPermission?.REPORT_GENERATION.campaignLevel) {
    reportOptions = CAMPAIGN_LEVEL_REPORT_OPTIONS;
  }
  if (userPermission?.REPORT_GENERATION.comprehensiveAccess) {
    reportOptions = COMPREHENSIVE_LEVEL_REPORT_OPTIONS;
  }
  if (userPermission?.YIELD.noAccess || !config.enableYieldManagement) {
    const YieldReports = [
      ReportType.YieldAdTagKeywordCategory,
      ReportType.YieldGroup,
      ReportType.SupplySidePlatformProvider,
    ];
    reportOptions = reportOptions.filter(item => !YieldReports.includes(item.value as ReportType));
  }
  return reportOptions;
};

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | [];
  queryStyle?: 'long' | 'short';
};

export const getReportFilterGroups = ({
  reportTypeOptions,
}: {
  reportTypeOptions: { label: string; value: string }[];
}): TableFilterGroup[] => [
  {
    id: 'report-filters',
    filters: [
      {
        id: REPORT_TYPE_FILTER_ID,
        label: 'Report Type',
        selectionMode: 'single' as const,
        list: {
          options: reportTypeOptions
            .filter(option => option.value !== 'all')
            .map(option => ({ label: option.label, value: option.value })),
          search: { enabled: true, placeholder: 'Search report types' },
        },
      },
    ],
  },
];

export const getReportFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const type = getFilterQuery(REPORT_TYPE_FILTER_ID);
  const typeValue = !Array.isArray(type) ? type?.value : undefined;
  if (typeValue) {
    value[REPORT_TYPE_FILTER_ID] = [typeValue];
  }

  return value;
};

export const getReportFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedType = value[REPORT_TYPE_FILTER_ID]?.[0];

  return [
    {
      key: REPORT_TYPE_QUERY_KEY,
      value: selectedType ? { label: '', value: selectedType } : [],
      queryStyle: 'short',
    },
    // Clear the legacy name param from the previous filter query format.
    {
      key: `${REPORT_TYPE_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

type ShowDeleteReportDialogArgs = {
  reportId: string;
  isOffsite: boolean;
  reportService: ReportService;
  onSuccess: () => void;
};

export const showDeleteReportDialog = ({
  reportId,
  isOffsite,
  reportService,
  onSuccess,
}: ShowDeleteReportDialogArgs) => {
  showCarterDialog({
    title: `Delete ${isOffsite ? 'Unified' : 'Onsite'} Report?`,
    variant: 'error',
    content: 'This action will delete the report. Please confirm the action.',
    testId: `${isOffsite ? 'offsite' : 'onsite'}-report-delete-dialog`,
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: 'confirm-delete',
        children: 'Yes, Delete',
        variant: 'primary',
        color: 'negative',
        onClick: () =>
          reportService
            .deleteReport(reportId)
            .then(() => {
              showSnackbar({ message: 'Report deleted successfully', type: 'success' });
              onSuccess();
            })
            .catch((err: Error) => {
              logger.error(err);
            }),
      },
    ],
  });
};

type ShowDeleteScheduleDialogArgs = {
  schedule: Schedule;
  reportService: ReportService;
  onSuccess: () => void;
};

export const showDeleteScheduleDialog = ({ schedule, reportService, onSuccess }: ShowDeleteScheduleDialogArgs) => {
  showCarterDialog({
    title: 'Delete Schedule?',
    variant: 'error',
    content: `This action will delete the schedule for "${schedule.name}". Please confirm the action.`,
    testId: 'report-schedule-delete-dialog',
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: 'confirm-delete',
        children: 'Yes, Delete',
        variant: 'primary',
        color: 'negative',
        onClick: () =>
          reportService
            .deleteSchedule(schedule.id as string)
            .then(() => {
              showSnackbar({ message: 'Schedule deleted successfully', type: 'success' });
              onSuccess();
            })
            .catch((err: Error) => {
              logger.error(err);
            }),
      },
    ],
  });
};

type TColumnOptions = {
  handleDownloadReport: (reportId: string) => Promise<void>;
  handleDeleteReport: (reportId: string) => void;
  handleEditReport: (reportId: string) => void;
  handleReportDetails: (report: Report) => void;
  hasReportEditAccess?: boolean;
};

export const getReportListColumns = (options: TColumnOptions) => {
  const { handleDownloadReport, handleReportDetails, handleDeleteReport, handleEditReport, hasReportEditAccess } =
    options;
  const columnHelper = createColumnHelper<Report>();
  const columns: ColumnDef<Report, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,
      size: 200,
      cell: ({ getValue }) => (
        <Typography variant="body-strong" length={50}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('type', {
      header: 'Report Type',
      enableSorting: true,
      size: 140,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={40}>
          {getReportTypeLabel(getValue()) ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('scheduleFrequency', {
      header: 'Schedule',
      enableSorting: false,
      size: 120,
      cell: ({ getValue }) => <Typography variant="body-medium">{convertToTitleCase(getValue() ?? '--')}</Typography>,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created On',
      enableSorting: true,
      enableHiding: true,
      size: 160,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created By',
      enableSorting: true,
      size: 160,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={30}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('ownerRoleType', {
      header: 'Owner Role',
      enableSorting: false,
      size: 140,
      cell: ({ getValue }) => <Typography variant="body-medium">{capitalize(getValue()) || '--'}</Typography>,
    }),
    columnHelper.display({
      id: 'Download',
      header: 'Export',
      meta: { label: 'Export' },
      enableSorting: false,
      size: 100,
      cell: ({ row }) => {
        const report = row.original;
        const backgroundJobStatus = report.backgroundJob?.status;
        if (backgroundJobStatus && backgroundJobStatus !== BackgroundJobStatusType.Completed) {
          return (
            <Tooltip title={report.backgroundJob?.message ?? ''}>
              <div className={styles.status_chip_container}>
                <Chip label={getChronJobStatusLabel(backgroundJobStatus)} intent="warning" size="small" />
              </div>
            </Tooltip>
          );
        }
        return (
          <div className={styles.download_icon}>
            <Button
              variant="tertiary"
              size="small"
              startIcon={<DownloadIcon />}
              aria-label="Download report"
              onClick={() => handleDownloadReport(row.original.id)}
              data-testid="reporting-download-button"
            />
          </div>
        );
      },
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Options',
      size: 90,
      cell: ({ row }) => {
        const items: MoreMenuItem[] = [
          {
            id: 'more-details',
            label: 'More Details',
            onClick: () => handleReportDetails(row.original),
          },
        ];
        if (hasReportEditAccess) {
          if (!row.original.scheduleFrequency) {
            items.push({
              id: 'edit-report',
              label: 'Edit Report',
              variant: 'brand',
              onClick: () => handleEditReport(row.original.id),
            });
          }
          items.push({
            id: 'delete-report',
            label: 'Delete Report',
            variant: 'danger',
            onClick: () => handleDeleteReport(row.original.id),
          });
        }
        return <MoreMenu items={items} />;
      },
    }),
  );
  return columns;
};

type TScheduleColumnOptions = {
  handleReportDetails: (row: Schedule) => void;
  handleReportEdit: (row: Schedule) => void;
  handleScheduleDelete: (row: Schedule) => void;
  hasReportEditAccess?: boolean;
};

export const getScheduleReportListColumns = (options: TScheduleColumnOptions) => {
  const { handleReportDetails, handleReportEdit, handleScheduleDelete, hasReportEditAccess } = options;
  const columnHelper = createColumnHelper<Schedule>();
  const columns: ColumnDef<Schedule, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Report Name',
      enableSorting: true,
      size: 200,
      cell: ({ getValue }) => (
        <Typography variant="body-strong" length={60}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('type', {
      header: 'Report Type',
      enableSorting: true,
      size: 160,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={40}>
          {getReportTypeLabel(getValue()) ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('scheduleTime', {
      header: 'Schedule Time',
      enableSorting: false,
      size: 160,
      cell: ({ row, getValue }) => (
        <Typography variant="body-medium">
          {getTimeFrequencyLabel(row.original.scheduleFrequency as ReportScheduleFreq, getValue()) || '--'}
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'options',
      enableSorting: false,
      header: 'Options',
      size: 90,
      cell: ({ row }) => {
        const items: MoreMenuItem[] = [
          {
            id: 'more-details',
            label: 'More Details',
            onClick: () => handleReportDetails(row.original),
          },
        ];
        if (hasReportEditAccess) {
          items.push(
            {
              id: 'edit-settings',
              label: 'Edit Settings',
              variant: 'brand',
              onClick: () => handleReportEdit(row.original),
            },
            {
              id: 'delete-schedule',
              label: 'Delete Schedule',
              variant: 'danger',
              onClick: () => handleScheduleDelete(row.original),
            },
          );
        }
        return <MoreMenu items={items} />;
      },
    }),
  );
  return columns;
};

export const getReportRecipientsColumns = () => {
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: ColumnDef<UserAdvanced, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={30}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      cell: ({ getValue }) => <Typography variant="body-medium">{getValue() ?? '--'}</Typography>,
    }),
  );
  return columns;
};

const TextCell = ({ value, length = 40 }: { value?: Maybe<string>; length?: number }) => (
  <Typography variant="body-medium" length={length}>
    {value ?? '--'}
  </Typography>
);

const IdCell = ({ value }: { value?: Maybe<string> }) => <Badge size="medium">{value ?? '--'}</Badge>;

const getCampaignListColumns = () => {
  const columnHelper = createColumnHelper<Campaign>();
  const columns: ColumnDef<Campaign, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Campaign Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser',
      cell: ({ getValue }) => <TextCell value={getValue()} length={30} />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => <DateTime date={getValue()} />,
    }),
  );
  return columns;
};

const getAdItemListColumns = () => {
  const columnHelper = createColumnHelper<AdItem>();
  const columns: ColumnDef<AdItem, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('type', {
      header: 'Type',
      cell: ({ getValue }) => <TextCell value={convertToTitleCase(getValue() ?? '--')} />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => <DateTime date={getValue()} />,
    }),
  );
  return columns;
};

const getCreativeListColumns = () => {
  const columnHelper = createColumnHelper<Creative>();
  const columns: ColumnDef<Creative, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Creative ID',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('sizeType', {
      header: 'Type',
      cell: ({ getValue }) => <TextCell value={convertToTitleCase(getValue() ?? '--')} />,
    }),
    columnHelper.accessor('adSize', {
      header: 'Size',
      cell: ({ getValue }) => <TextCell value={convertToTitleCase(getValue() ?? '--')} />,
    }),
  );
  return columns;
};

const getWalletListColumns = () => {
  const columnHelper = createColumnHelper<Wallet>();
  const columns: ColumnDef<Wallet, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Wallet Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created By',
      cell: ({ getValue }) => <TextCell value={getValue()} length={30} />,
    }),
    columnHelper.accessor('userGroupMapping', {
      header: '# of members',
      cell: ({ getValue }) => <TextCell value={getValue()?.length > 0 ? String(getValue().length) : '--'} />,
    }),
  );
  return columns;
};

const getInventoryColumns = () => {
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      cell: ({ getValue }) => <TextCell value={getValue()} />,
    }),
    columnHelper.accessor('adSize', {
      header: 'Ad Type',
      cell: ({ getValue }) => <TextCell value={convertToTitleCase(getValue() ?? '--')} />,
    }),
    columnHelper.accessor('pageType', {
      header: 'Page Type',
      cell: ({ getValue }) => <TextCell value={convertToTitleCase(getValue() ?? '--')} />,
    }),
  );
  return columns;
};

const getAdvertiserColumns = () => {
  const columnHelper = createColumnHelper<Advertiser>();
  const columns: ColumnDef<Advertiser, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'Advertiser Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
  );
  return columns;
};

const getParentCompanyColumns = () => {
  const columnHelper = createColumnHelper<ParentCompany>();
  const columns: ColumnDef<ParentCompany, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'Parent Company Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
  );
  return columns;
};

const getSSPGroupColumns = () => {
  const columnHelper = createColumnHelper<SupplySidePlatform>();
  const columns: ColumnDef<SupplySidePlatform, any>[] = [];
  columns.push(
    columnHelper.accessor('sspName', {
      header: 'Type',
      cell: ({ getValue }) => <TextCell value={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'SSP Group Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
  );
  return columns;
};

const getUnifiedCampaignListColumns = () => {
  const columnHelper = createColumnHelper<UnifiedCampaign>();
  const columns: ColumnDef<UnifiedCampaign, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Campaign Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('brandName', {
      header: 'Advertiser',
      cell: ({ getValue }) => <TextCell value={getValue()} length={30} />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => <DateTime date={getValue()} />,
    }),
  );
  return columns;
};

const getUnifiedAdItemListColumns = () => {
  const columnHelper = createColumnHelper<UnifiedAdItemProjection>();
  const columns: ColumnDef<UnifiedAdItemProjection, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={30} />,
    }),
    columnHelper.accessor('campaignId', {
      header: 'Campaign Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
  );
  return columns;
};

const getUnifiedCreativeListColumns = () => {
  const columnHelper = createColumnHelper<UnifiedCreativeProjection>();
  const columns: ColumnDef<UnifiedCreativeProjection, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
    columnHelper.accessor('id', {
      header: 'Creative Id',
      cell: ({ getValue }) => <IdCell value={getValue()} />,
    }),
    columnHelper.accessor('type', {
      header: 'Creative Type',
      cell: ({ getValue }) => <TextCell value={getValue()} />,
    }),
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
  );
  return columns;
};

const getUnifiedDealListColumns = () => {
  const columnHelper = createColumnHelper<{ id: string }>();
  const columns: ColumnDef<{ id: string }, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'Name',
      cell: ({ getValue }) => <TextCell value={getValue()} length={60} />,
    }),
  );
  return columns;
};

export const getCreateReportColumns = (type: ReportType | 'advertiser' | 'parent') => {
  switch (type) {
    case ReportType.Campaign:
      return getCampaignListColumns();
    case ReportType.AdItem:
      return getAdItemListColumns();
    case ReportType.Creative:
      return getCreativeListColumns();
    case ReportType.Wallet:
      return getWalletListColumns();
    case ReportType.Inventory:
      return getInventoryColumns();
    case 'advertiser':
      return getAdvertiserColumns();
    case 'parent':
      return getParentCompanyColumns();
    case ReportType.SupplySidePlatformProvider:
      return getSSPGroupColumns();
    case ReportType.ChannelLevelAdItem:
    case ReportType.UnifiedCampaign:
      return getUnifiedCampaignListColumns();
    case ReportType.UnifiedAdItem:
      return getUnifiedAdItemListColumns();
    case ReportType.UnifiedCreative:
      return getUnifiedCreativeListColumns();
    case ReportType.Deal:
      return getUnifiedDealListColumns();
    default:
      return [] as any[];
  }
};

const getReportMetricOptions = (type: ReportType) => {
  switch (type) {
    case ReportType.Campaign:
    case ReportType.AdItem:
      return CAMPAIGN_METRIC_OPTIONS;
    case ReportType.Creative:
      return CREATIVE_METRIC_OPTIONS;
    case ReportType.Inventory:
      return INVENTORY_METRIC_OPTIONS;
    case ReportType.InventoryKeywordCategory:
      return INVENTORY_KEYWORD_METRIC_OPTIONS;
    case ReportType.ShareOfVoice:
      return SHARE_OF_VOICE_METRIC_OPTIONS;
    case ReportType.ChannelLevelAdItem:
    case ReportType.UnifiedCampaign:
      return UNIFIED_CAMPAIGN_METRIC_OPTIONS;
    default:
      return undefined;
  }
};

export const getSelectedMetricsForReport = (report?: Report) => {
  if (report?.metrics && report?.type) {
    const allOptions = getReportMetricOptions(report.type as ReportType);
    if (allOptions) {
      const formattedMetrics = Object.entries(allOptions)
        .filter(([_, value]) => report?.metrics?.includes(value))
        .map(([key]) => key);
      return formattedMetrics;
    }
  }
  return [];
};
