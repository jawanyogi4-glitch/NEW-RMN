import { ReactNode, useMemo } from 'react';
import { Report, ReportScheduleFreq, ReportType, Schedule } from 'types';
import { Chip, Drawer, Typography } from 'carter-dsl';
import { convertToTitleCase } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from '../../styles/drawers/report-details-drawer.module.scss';
import stackedStyles from '../../styles/drawers/stacked-drawer.module.scss';
import { getReportTypeLabel, getSelectedMetricsForReport } from '../../helper/report-list.helper';

interface TReportDetailProps {
  open: boolean;
  report?: Report | Schedule | null;
  handleClose: () => void;
  handleEdit?: () => void;
  /** Set when opened from inside another drawer, so the panel reads as stacked. */
  stacked?: boolean;
}

const DetailField = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles.field}>
    <Typography variant="label-default" className={styles.field_label}>
      {label}
    </Typography>
    {children}
  </div>
);

const DetailValue = ({ value, length = 60 }: { value?: string | null; length?: number }) => (
  <Typography variant="body-strong" length={length}>
    {value || '--'}
  </Typography>
);

const ChipList = ({ items, getLabel }: { items: string[]; getLabel?: (item: string) => string }) => (
  <div className={styles.chip_wrapper}>
    {items.map(item => (
      <Chip key={item} size="small" intent="neutral" emphasis="subtle" label={getLabel?.(item) ?? item} />
    ))}
  </div>
);

const ReportDetailsDrawer: React.FC<TReportDetailProps> = props => {
  const { open, report, handleClose, handleEdit, stacked = false } = props;
  const { user, permission } = useUser();
  const { getParsedDate } = useDateParser();

  const isUnscheduledReport = ![
    ReportScheduleFreq.Daily,
    ReportScheduleFreq.Weekly,
    ReportScheduleFreq.Monthly,
  ].includes(report?.scheduleFrequency as ReportScheduleFreq);

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const reportPeriod = isUnscheduledReport
    ? `${getParsedDate((report as Report)?.reportPeriodStart)} - ${getParsedDate((report as Report)?.reportPeriodEnd)}`
    : '--';

  const hasGroupedReportField = [
    ReportType.Financial,
    ReportType.InventoryKeywordCategory,
    ReportType.ShareOfVoice,
  ].includes(report?.type as ReportType);

  const isGroupReport = useMemo(() => {
    if (report?.type === ReportType.Financial) {
      return report.groupedFinancial;
    }
    if (report?.type === ReportType.InventoryKeywordCategory) {
      return report.groupedInventoryKeywordCategory;
    }
    if (report?.type === ReportType.ShareOfVoice) {
      return report.groupedShareOfVoice;
    }
    return false;
  }, [report]);

  const selectedMetrics = getSelectedMetricsForReport(report as Report);
  const recipientEmails = report?.recipientEmails?.filter((email): email is string => Boolean(email)) ?? [];

  return (
    <Drawer
      open={open}
      drawerWidth={stacked ? 'sm' : 'md'}
      className={stacked ? stackedStyles.stacked_panel : undefined}
      onOpenChange={nextOpen => {
        if (!nextOpen) handleClose();
      }}
      header={{
        title: 'Report Detail',
        description: 'Configuration used to generate this report',
        onClose: handleClose,
      }}
      actions={[
        { children: 'Close', variant: 'secondary', onClick: handleClose },
        ...(hasReportEditAccess && handleEdit
          ? [{ children: 'Edit Report', variant: 'primary' as const, onClick: handleEdit }]
          : []),
      ]}
    >
      <div className={styles.container}>
        <DetailField label="Name">
          <DetailValue value={report?.name} />
        </DetailField>

        <div className={styles.row}>
          <DetailField label="Report Type">
            <DetailValue value={getReportTypeLabel(report?.type)} length={40} />
          </DetailField>
          <DetailField label={isUnscheduledReport ? 'Report Period' : 'Scheduled'}>
            <DetailValue
              value={isUnscheduledReport ? reportPeriod : convertToTitleCase(report?.scheduleFrequency || '--')}
            />
          </DetailField>
        </div>

        <div className={styles.row}>
          <DetailField label="Created On">
            <DetailValue value={getParsedDate(report?.createdAt, DATE_FORMAT.MM_D_YYYY_H_MM_A)} />
          </DetailField>
          <DetailField label="Created By">
            <DetailValue value={report?.ownerName} length={30} />
          </DetailField>
        </div>

        <div className={styles.row}>
          <DetailField label="Report Coverage">
            <DetailValue value={getReportTypeLabel(report?.type)} length={40} />
          </DetailField>
          {hasGroupedReportField && (
            <DetailField label="Grouped Report">
              <DetailValue value={isGroupReport ? 'Yes' : 'No'} />
            </DetailField>
          )}
        </div>

        {report?.type === ReportType.ChannelLevelAdItem && (
          <DetailField label="Channel Coverage">
            <ChipList
              items={
                report.coverAllChannel
                  ? ['All']
                  : report.coverageChannels?.filter((channel): channel is string => Boolean(channel)) ?? []
              }
            />
          </DetailField>
        )}

        {selectedMetrics.length > 0 && (
          <DetailField label="Metric Included">
            <ChipList items={selectedMetrics} />
          </DetailField>
        )}

        {recipientEmails.length > 0 && (
          <DetailField label="Email Recipients">
            <ChipList items={recipientEmails} getLabel={item => (user?.email === item ? `${item} (You)` : item)} />
          </DetailField>
        )}
      </div>
    </Drawer>
  );
};

export default ReportDetailsDrawer;
