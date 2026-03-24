import { useEffect } from 'react';
import { useFormikContext } from 'formik';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Maybe, ReportType, UserAdvanced, UserType } from 'types';
import { TReportForm } from '@/modules/reporting/helper/report';
import { UNIFIED_CAMPAIGN_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import useUser from '@/contexts/user-data/user-data.hook';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';
import ReportOffsiteCampaignSelection from '../common/offsite/report-offsite-campaign-selection.component';

interface IUnifiedCampaignReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const UnifiedCampaignReportForm: React.FC<IUnifiedCampaignReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const reportType = ReportType.UnifiedCampaign;

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;

  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const { values, errors, setValues, setFieldValue } = useFormikContext<TReportForm>();

  // Get the form data based on report type
  const formValues = values[reportType];
  const formErrors = errors[reportType];

  const campaignMetrics = Object.entries(UNIFIED_CAMPAIGN_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue(`${reportType}.coverAllAdvertiser`, 'true');
    }
  }, [currentUser]);

  return (
    <div className={styles.container}>
      <ReportMetricSelection
        enableBorderBottom
        fieldKey={`${reportType}.metrics`}
        selected={formValues?.metrics || []}
        metrics={campaignMetrics}
        errorMessage={formErrors?.metrics as string}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Coverage
      </Typography>

      <ReportOffsiteCampaignSelection
        coverAllCampaign={formValues.coverAllCampaign}
        coverageCampaignIds={formValues.coverageCampaignIds}
        handleCampaignSelect={selected => setFieldValue(`${reportType}.coverageCampaignIds`, selected)}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              coverAllCampaign: value,
              coverageAdvertiserIds: null,
              coverAllParentAdvertiser: value ? true : null,
              coverageParentAdvertiserIds: [],
              coverageCampaignIds: [],
              coverAllAdvertiser: value ? true : null,
            },
          }));
        }}
      />
      {hasAccess && formValues?.coverAllCampaign && (
        <ReportParentAdvertiserSelection enableBorderTop isEditMode={isEditMode} reportType={reportType} />
      )}
    </div>
  );
};

export default UnifiedCampaignReportForm;
