import capitalize from 'lodash/capitalize';
import { Button, carterColors, ColumnDef, createColumnHelper, Tooltip, Typography } from 'shyftlabs-dsl';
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
import { LabelToolTip } from '@/components/tooltip';
import { UserPermissionType } from '@/types/users';
import { DATE_FORMAT } from '@/common/constants';
import StatusChip from '@/components/status-chip/status-chip.component';
import { DownloadIcon } from '@/lib/icons';
import MoreMenu from '@/components/menu/menu.component';
import styles from '../styles/report-list.module.scss';
import {
  CAMPAIGN_METRIC_OPTIONS,
  CREATIVE_METRIC_OPTIONS,
  INVENTORY_KEYWORD_METRIC_OPTIONS,
  INVENTORY_METRIC_OPTIONS,
  SHARE_OF_VOICE_METRIC_OPTIONS,
  UNIFIED_CAMPAIGN_METRIC_OPTIONS,
} from '../constants/reportingConstants';

const offsiteCampaignType = [
  { label: 'All Report Types', value: 'all' },
  { label: 'Channel Level Performance', value: ReportType.ChannelLevelAdItem },
  { label: 'Unified Campaign', value: ReportType.UnifiedCampaign },
  { label: 'Unified Ad Item', value: ReportType.UnifiedAdItem },
  { label: 'Unified Creative', value: ReportType.UnifiedCreative },
  { label: 'Campaign Level Daily Report (Carter Channel)', value: ReportType.CarterCampaignLevel },
  { label: 'Ad Item Level Daily Report (Carter Channel)', value: ReportType.CarterAdItemLevel },
  { label: 'Creative Level Daily Report (Carter Channel)', value: ReportType.CarterCreativeLevel },
  { label: 'Deal ID Report (Carter Channel)', value: ReportType.Deal },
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

      cell: ({ getValue }) => <LabelToolTip label={getValue()} trimLength={50} />,
    }),
    columnHelper.accessor('type', {
      header: 'Report Type',
      enableSorting: true,
      cell: ({ getValue }) => getReportTypeLabel(getValue()) ?? '--',
    }),
    columnHelper.accessor('scheduleFrequency', {
      header: 'Schedule',

      enableSorting: false,
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created On',
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created By',
      enableSorting: true,
    }),
    columnHelper.accessor('ownerRoleType', {
      header: 'Owner Role',
      enableSorting: false,
      cell: ({ getValue }) => capitalize(getValue()),
    }),
    columnHelper.display({
      id: 'Download',
      header: () => <p className={styles.download_header}>Download</p>,
      enableSorting: false,
      cell: ({ row }) => {
        const report = row.original;
        if (report.backgroundJob?.status && report.backgroundJob?.status !== BackgroundJobStatusType.Completed) {
          return (
            <Tooltip title={report.backgroundJob?.message}>
              <span>
                <StatusChip
                  centerAlign
                  variant={report.backgroundJob?.status?.toLowerCase()}
                  label={getChronJobStatusLabel(report.backgroundJob?.status)}
                />
              </span>
            </Tooltip>
          );
        }
        return (
          <Button
            icon={<DownloadIcon />}
            className={styles.download_icon}
            variant="text-only"
            onClick={() => handleDownloadReport(row?.original.id)}
            data-testid="reporting-download-button"
          />
        );
      },
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Options',
      cell: ({ row }) => {
        const options: any[] = [
          {
            label: 'More Details',
            onClick: () => {
              handleReportDetails(row.original);
            },
          },
        ];
        if (hasReportEditAccess) {
          if (!row.original.scheduleFrequency) {
            options.push({
              label: 'Edit Report',
              onClick: () => handleEditReport(row.original.id),
              apply: () => <p style={{ color: carterColors['light-blue'] }}>Edit Report</p>,
            });
          }
          options.push({
            label: 'Delete Report',
            onClick: () => handleDeleteReport(row.original.id),
            apply: () => <p style={{ color: carterColors['red-700'] }}>Delete Report</p>,
          });
        }
        return <MoreMenu options={options} />;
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('type', {
      header: 'Report Type',
      enableSorting: true,
      cell: ({ getValue }) => getReportTypeLabel(getValue()) ?? '--',
    }),
    columnHelper.accessor('scheduleTime', {
      header: 'Schedule Time',

      enableSorting: false,
      cell: ({ row, getValue }) =>
        getTimeFrequencyLabel(row.original.scheduleFrequency as ReportScheduleFreq, getValue()) || '--',
    }),
    columnHelper.display({
      id: 'options',

      enableSorting: false,
      header: 'Options',
      cell: ({ row }) => {
        const options: any[] = [
          {
            label: 'More Details',
            onClick: () => handleReportDetails(row.original),
          },
        ];
        if (hasReportEditAccess) {
          options.push({
            label: 'Edit Settings',
            onClick: () => handleReportEdit(row.original),
            apply: () => <p style={{ color: carterColors['light-blue'] }}>Edit Report</p>,
          });
          options.push({
            label: 'Delete Schedule',
            onClick: () => handleScheduleDelete(row.original),
            apply: () => <p style={{ color: carterColors['red-700'] }}>Delete Schedule</p>,
          });
        }
        return <MoreMenu options={options} />;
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
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      cell: ({ getValue }) => getValue(),
    }),
  );
  return columns;
};

const getCampaignListColumns = () => {
  const columnHelper = createColumnHelper<Campaign>();
  const columns: ColumnDef<Campaign, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'Campaign Id',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser',
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime />,
    }),

    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime />,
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item Id',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('type', {
      header: 'Type',
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime />,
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'Creative ID',
      cell: ({ getValue }) => getValue(),
    }),

    columnHelper.accessor('sizeType', {
      header: 'Type',
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
    }),

    columnHelper.accessor('adSize', {
      header: 'Size',
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'WalletId',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created By',
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('userGroupMapping', {
      header: '# of members',
      cell: ({ getValue }) => (getValue()?.length > 0 ? getValue().length : '--'),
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('adSize', {
      header: 'Ad Type',
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
    }),
    columnHelper.accessor('pageType', {
      header: 'Page Type',
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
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
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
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
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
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
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('id', {
      header: 'SSP Group Id',
      cell: ({ getValue }) => getValue(),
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'Campaign Id',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('brandName', {
      header: 'Advertiser',
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime />,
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
      cell: ({ getValue }) => <LabelToolTip trimLength={300} label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item Id',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('campaignId', {
      header: 'Campaign Id',
      cell: ({ getValue }) => getValue(),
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
      cell: ({ getValue }) => <Typography trimLength={300}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('id', {
      header: 'Creative Id',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('type', {
      header: 'Creative Type',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      cell: ({ getValue }) => <Typography trimLength={300}>{getValue()}</Typography>,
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
      cell: ({ getValue }) => <Typography trimLength={300}>{getValue()}</Typography>,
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
