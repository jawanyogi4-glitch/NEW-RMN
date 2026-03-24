import { useFormikContext } from 'formik';
import { useEffect } from 'react';
import { ChannelCode, Maybe, ReportType, UserAdvanced } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import { CARTER_CAMPAIGN_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { TReportForm } from '@/modules/reporting/helper/report';
import ReportOffsiteChannelSelection from '../common/offsite/report-offsite-channel-selection.component';
import ReportMetricSelection from '../common/report-metric-selection.component';
import ReportOffsiteCampaignSelection from '../common/offsite/report-offsite-campaign-selection.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';
import styles from '../../../styles/forms/common/report-offsite-channel-selection.module.scss';

interface IReportCarterCampaignLevel {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const ReportCarterCampaignLevel: React.FC<IReportCarterCampaignLevel> = props => {
  const { currentUser, isEditMode } = props;
  const { isPublisher } = useUser();

  const {
    values: { type: reportType, CARTER_CAMPAIGN_LEVEL },
    errors,
    setFieldValue,
    setValues,
  } = useFormikContext<TReportForm>();

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue(`${reportType}.coverAllAdvertiser`, 'true');
    }
  }, [currentUser]);

  const hasAccessToMultipleAdvertiser = isPublisher || Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;

  const values = CARTER_CAMPAIGN_LEVEL;

  const selectedChannels = values?.coverageChannels ?? [];

  const campaignMetrics = Object.entries(CARTER_CAMPAIGN_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  return (
    <div className={styles.container}>
      <ReportOffsiteChannelSelection
        selectedChannels={selectedChannels}
        enabledChannels={[ChannelCode.CarterDsp]}
        selectedSeats={values.seats}
        handleChannelChange={() => {}}
        handleSeatChange={seats => setFieldValue(`${reportType}.seats`, seats)}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Configuration
      </Typography>

      <ReportMetricSelection
        disableMarginTop
        fieldKey={`${reportType}.metrics`}
        selected={values?.metrics || []}
        metrics={campaignMetrics}
        errorMessage={errors.CARTER_CAMPAIGN_LEVEL?.metrics as string}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Coverage
      </Typography>

      <ReportOffsiteCampaignSelection
        campaignFilters={{
          channelCodes: values.coverageChannels?.length ? values.coverageChannels : undefined,
        }}
        coverAllCampaign={values.coverAllCampaign}
        coverageCampaignIds={values.coverageCampaignIds}
        handleCampaignSelect={selected => setFieldValue(`${reportType}.coverageCampaignIds`, selected)}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev.CARTER_CAMPAIGN_LEVEL,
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

      {hasAccessToMultipleAdvertiser && values?.coverAllCampaign && (
        <ReportParentAdvertiserSelection
          enableBorderTop
          isEditMode={isEditMode}
          reportType={ReportType.CarterCampaignLevel}
        />
      )}
    </div>
  );
};

export default ReportCarterCampaignLevel;
