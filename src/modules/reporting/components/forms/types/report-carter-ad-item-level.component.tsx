import { useFormikContext } from 'formik';
import { useEffect } from 'react';
import { ChannelCode, Maybe, ReportType, UserAdvanced } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import { CARTER_AD_ITEM_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { TReportForm } from '@/modules/reporting/helper/report';
import {
  getAdvertiserCoverageDefaults,
  getFilteredReportAdEntities,
} from '@/modules/reporting/helper/create-report.helper';
import ReportOffsiteChannelSelection from '../common/offsite/report-offsite-channel-selection.component';
import ReportMetricSelection from '../common/report-metric-selection.component';
import ReportOffsiteCampaignSelection from '../common/offsite/report-offsite-campaign-selection.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';
import styles from '../../../styles/forms/common/report-offsite-channel-selection.module.scss';
import ReportOffsiteAdItemSelection from '../common/offsite/report-offsite-ad-item-selection.component';

interface IReportCarterAdItemLevel {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const ReportCarterAdItemLevel: React.FC<IReportCarterAdItemLevel> = props => {
  const { currentUser, isEditMode } = props;
  const { isPublisher } = useUser();

  const {
    values: { CARTER_AD_ITEM_LEVEL },
    errors,
    setFieldValue,
    setValues,
  } = useFormikContext<TReportForm>();

  const reportType = ReportType.CarterAdItemLevel;

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue(`${reportType}.coverAllAdvertiser`, 'true');
    }
  }, [currentUser]);

  const hasAccessToMultipleAdvertiser = isPublisher || Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;

  const values = CARTER_AD_ITEM_LEVEL;

  const selectedChannels = values?.coverageChannels ?? [];

  const adItemMetrics = Object.entries(CARTER_AD_ITEM_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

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
        metrics={adItemMetrics}
        errorMessage={errors.CARTER_AD_ITEM_LEVEL?.metrics as string}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Coverage
      </Typography>

      <ReportOffsiteCampaignSelection
        coverAllCampaign={values.coverAllCampaign}
        coverageCampaignIds={values.coverageCampaignIds}
        handleCampaignSelect={selected => {
          const entities = getFilteredReportAdEntities({ campaigns: selected, adItems: values.coverageAdItemIds });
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
          campaignIds: values.coverageCampaignIds?.length ? values.coverageCampaignIds.map(item => item.id) : undefined,
        }}
        coverAllAdItem={values.coverAllAdItem}
        coverageAdItemIds={values.coverageAdItemIds}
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

      {hasAccessToMultipleAdvertiser && values?.coverAllCampaign && values.coverAllAdItem && (
        <ReportParentAdvertiserSelection enableBorderTop isEditMode={isEditMode} reportType={reportType} />
      )}
    </div>
  );
};

export default ReportCarterAdItemLevel;
