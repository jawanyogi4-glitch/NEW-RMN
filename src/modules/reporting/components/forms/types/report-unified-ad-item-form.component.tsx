import { useEffect } from 'react';
import { useFormikContext } from 'formik';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Maybe, ReportType, UserAdvanced } from 'types';
import { TReportForm } from '@/modules/reporting/helper/report';
import { UNIFIED_CAMPAIGN_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import useUser from '@/contexts/user-data/user-data.hook';
import {
  getAdvertiserCoverageDefaults,
  getFilteredReportAdEntities,
} from '@/modules/reporting/helper/create-report.helper';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';
import ReportOffsiteCampaignSelection from '../common/offsite/report-offsite-campaign-selection.component';
import ReportOffsiteAdItemSelection from '../common/offsite/report-offsite-ad-item-selection.component';

interface IUnifiedAdItemReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const UnifiedAdItemReportForm: React.FC<IUnifiedAdItemReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { isPublisher } = useUser();

  const reportType = ReportType.UnifiedAdItem;

  const hasAccessToMultipleAdvertiser = isPublisher || Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;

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
        handleCampaignSelect={selected => {
          const entities = getFilteredReportAdEntities({ campaigns: selected, adItems: formValues.coverageAdItemIds });
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              coverageCampaignIds: selected,
              coverageAdItemIds: entities.adItems,
            },
          }));
        }}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              ...getAdvertiserCoverageDefaults(value),
              coverAllCampaign: value,
              coverageCampaignIds: [],
              coverAllAdItem: true,
              coverageAdItemIds: [],
            },
          }));
        }}
      />

      <ReportOffsiteAdItemSelection
        enableBorderTop
        additionalFilters={{
          campaignIds: formValues.coverageCampaignIds?.length
            ? formValues.coverageCampaignIds.map(item => item.id)
            : undefined,
        }}
        coverAllAdItem={formValues.coverAllAdItem}
        coverageAdItemIds={formValues.coverageAdItemIds}
        handleAdItemSelect={selected => setFieldValue(`${reportType}.coverageAdItemIds`, selected)}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              ...getAdvertiserCoverageDefaults(value),
              ...(value === false ? { coverAllAdvertiser: true } : {}),
              coverAllAdItem: value,
              coverageAdItemIds: [],
            },
          }));
        }}
      />

      {hasAccessToMultipleAdvertiser && formValues?.coverAllCampaign && formValues.coverAllAdItem && (
        <ReportParentAdvertiserSelection enableBorderTop isEditMode={isEditMode} reportType={reportType} />
      )}
    </div>
  );
};

export default UnifiedAdItemReportForm;
