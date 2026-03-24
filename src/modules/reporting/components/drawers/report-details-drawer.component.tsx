import { Report, ReportScheduleFreq, ReportType, Schedule } from 'types';
import { Button, Chips, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import PageHeader from '@/components/page-header/page-header.component';
import { CloseIcon } from '@/lib/icons';
import { LabelToolTip } from '@/components/tooltip';
import { convertToTitleCase } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from '../../styles/drawers/report-details-drawer.module.scss';
import { getReportTypeLabel, getSelectedMetricsForReport } from '../../helper/report-list.helper';

interface TReportDetailProps {
  report: Report | Schedule;
  handleClose: () => void;
  handleEdit?: () => void;
}

const ReportDetailsDrawer: React.FC<TReportDetailProps> = props => {
  const { report, handleClose, handleEdit } = props;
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
    ? `${getParsedDate((report as Report).reportPeriodStart)} - ${getParsedDate((report as Report).reportPeriodEnd)}`
    : '--';

  const hasGroupedReportField = [
    ReportType.Financial,
    ReportType.InventoryKeywordCategory,
    ReportType.ShareOfVoice,
  ].includes(report?.type as ReportType);

  const isGroupReport = useMemo(() => {
    if (report.type === ReportType.Financial) {
      return report.groupedFinancial;
    }
    if (report.type === ReportType.InventoryKeywordCategory) {
      return report.groupedInventoryKeywordCategory;
    }
    if (report.type === ReportType.ShareOfVoice) {
      return report.groupedShareOfVoice;
    }
    return false;
  }, [report]);

  const selectedMetrics = getSelectedMetricsForReport(report as Report);

  return (
    <div className={styles.container}>
      <PageHeader title="Report Detail" ActionComponent={() => <CloseIcon onClick={handleClose} />} />
      <div className={styles.card_container}>
        <div className={styles.body_container}>
          <div className={styles.field}>
            <Typography variant="body-regular">Name</Typography>
            <Typography variant="subtitle-semibold">
              <LabelToolTip label={report?.name} />
            </Typography>
          </div>
          <div className={styles.row}>
            <div className={styles.field}>
              <Typography variant="body-regular">Report Type</Typography>
              <Typography variant="body-bold">{getReportTypeLabel(report?.type)}</Typography>
            </div>
            <div className={styles.field}>
              <Typography variant="body-regular">{isUnscheduledReport ? 'Report Period' : 'Scheduled'}</Typography>
              <Typography variant="body-bold">
                {isUnscheduledReport ? reportPeriod : convertToTitleCase(report?.scheduleFrequency || '--')}
              </Typography>
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <Typography variant="body-regular">Created On</Typography>
              <Typography variant="body-bold">
                {getParsedDate(report?.createdAt, DATE_FORMAT.MM_D_YYYY_H_MM_A)}
              </Typography>
            </div>
            <div className={styles.field}>
              <Typography variant="body-regular">Created By</Typography>
              <Typography variant="body-bold">{report?.ownerName}</Typography>
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <Typography variant="body-regular">Report Coverage</Typography>
              <Typography variant="body-bold">{getReportTypeLabel(report?.type)}</Typography>
            </div>
            {hasGroupedReportField && (
              <div className={styles.field}>
                <Typography variant="body-regular">Grouped Report</Typography>
                <Typography variant="body-bold">{isGroupReport ? 'Yes' : 'No'}</Typography>
              </div>
            )}
          </div>

          {report.type === ReportType.ChannelLevelAdItem && (
            <div className={styles.field}>
              <Typography variant="body-regular">Channel Coverage</Typography>
              <Chips
                options={report.coverAllChannel ? ['All'] : report.coverageChannels ?? []}
                className={styles.chip_wrapper}
              />
            </div>
          )}

          {Number(selectedMetrics?.length) > 0 && (
            <div className={styles.row}>
              <div className={styles.field}>
                <Typography variant="body-regular">Metric Included</Typography>
                <Chips options={selectedMetrics ?? []} className={styles.chip_wrapper} />
              </div>
            </div>
          )}

          {Number(report?.recipientEmails?.length) > 0 && (
            <div className={styles.row}>
              <div className={styles.field}>
                <Typography variant="body-regular">Email Recipients</Typography>
                <Chips
                  options={report?.recipientEmails ?? []}
                  className={styles.chip_wrapper}
                  getLabel={item => `${item} ${user?.email === item ? '(You)' : ''}`}
                />
              </div>
            </div>
          )}
        </div>

        <div className={styles.actions_container}>
          <Button label="Close" variant="text-only" onClick={handleClose} />
          {hasReportEditAccess && <Button label="Edit Report" variant="tertiary" onClick={handleEdit} />}
        </div>
      </div>
    </div>
  );
};

export default ReportDetailsDrawer;
