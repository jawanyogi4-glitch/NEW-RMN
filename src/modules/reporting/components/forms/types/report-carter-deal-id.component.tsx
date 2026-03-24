import { useFormikContext } from 'formik';
import { ReportType } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { CARTER_DEAL_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { TReportForm } from '@/modules/reporting/helper/report';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/common/report-offsite-channel-selection.module.scss';
import ReportOffsiteDealSelection from '../common/offsite/report-offsite-deal-selection.component';

const ReportCarterDealId: React.FC = () => {
  const {
    values: { DEAL },
    errors,
    setFieldValue,
    setValues,
  } = useFormikContext<TReportForm>();

  const reportType = ReportType.Deal;
  const values = DEAL;

  const dealMetrics = Object.entries(CARTER_DEAL_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  return (
    <div className={styles.container}>
      <ReportMetricSelection
        fieldKey={`${reportType}.metrics`}
        selected={values?.metrics || []}
        metrics={dealMetrics}
        errorMessage={errors.CARTER_CAMPAIGN_LEVEL?.metrics as string}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Coverage
      </Typography>

      <ReportOffsiteDealSelection
        coverAllDeals={values.coverAllDeals}
        coverageDealIds={values.coverageDealIds}
        handleDealIdSelect={selected => setFieldValue(`${reportType}.coverageDealIds`, selected)}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              coverAllDeals: value,
              coverageDealIds: [],
            },
          }));
        }}
      />
    </div>
  );
};

export default ReportCarterDealId;
