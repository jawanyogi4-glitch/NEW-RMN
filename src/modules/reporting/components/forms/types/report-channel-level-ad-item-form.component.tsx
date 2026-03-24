import { useFormikContext } from 'formik';
import { ChannelCode, Maybe, ReportType, UserAdvanced } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { useEffect } from 'react';
import { UNIFIED_CAMPAIGN_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from '../../../styles/forms/report-channel-selection-form.module.scss';
import { TReportForm } from '../../../helper/report';
import ReportOffsiteChannelSelection from '../common/offsite/report-offsite-channel-selection.component';
import ReportMetricSelection from '../common/report-metric-selection.component';
import ReportOffsiteCampaignSelection from '../common/offsite/report-offsite-campaign-selection.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';

interface IChannelSelectionForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const ReportChanelLevelAdItemForm: React.FC<IChannelSelectionForm> = props => {
  const { currentUser, isEditMode } = props;
  const { isPublisher } = useUser();

  const {
    values: { type: reportType, CHANNEL_LEVEL_AD_ITEM },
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

  const values = CHANNEL_LEVEL_AD_ITEM;

  const selectedChannels = values?.coverageChannels ?? [];

  const campaignMetrics = Object.entries(UNIFIED_CAMPAIGN_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  return (
    <div className={styles.container}>
      <ReportOffsiteChannelSelection
        disabledChannels={[ChannelCode.CarterDsp]}
        selectedChannels={selectedChannels}
        selectedSeats={values.seats}
        handleChannelChange={payload => {
          setValues(prev => ({
            ...prev,
            CHANNEL_LEVEL_AD_ITEM: {
              ...prev.CHANNEL_LEVEL_AD_ITEM,
              ...payload,
            },
          }));
        }}
        handleSeatChange={seats => setFieldValue('CHANNEL_LEVEL_AD_ITEM.seats', seats)}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Configuration
      </Typography>

      <ReportMetricSelection
        disableMarginTop
        fieldKey={`CHANNEL_LEVEL_AD_ITEM.metrics`}
        selected={values?.metrics || []}
        metrics={campaignMetrics}
        errorMessage={errors.CHANNEL_LEVEL_AD_ITEM?.metrics as string}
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
        handleCampaignSelect={selected => setFieldValue('CHANNEL_LEVEL_AD_ITEM.coverageCampaignIds', selected)}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev.CHANNEL_LEVEL_AD_ITEM,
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
          reportType={ReportType.ChannelLevelAdItem}
        />
      )}
    </div>
  );
};

export default ReportChanelLevelAdItemForm;
