import { useFormikContext } from 'formik';
import { useEffect } from 'react';
import { ChannelCode, Maybe, ReportType, UserAdvanced } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import { CARTER_CREATIVE_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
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
import ReportOffsiteCreativeSelection from '../common/offsite/report-offsite-creative-selection.component';

interface IReportCarterCreativeLevel {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const ReportCarterCreativeLevel: React.FC<IReportCarterCreativeLevel> = props => {
  const { currentUser, isEditMode } = props;
  const { isPublisher } = useUser();

  const {
    values: { CARTER_CREATIVE_LEVEL },
    errors,
    setFieldValue,
    setValues,
  } = useFormikContext<TReportForm>();

  const reportType = ReportType.CarterCreativeLevel;
  const formValues = CARTER_CREATIVE_LEVEL;

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue(`${reportType}.coverAllAdvertiser`, 'true');
    }
  }, [currentUser]);

  const hasAccessToMultipleAdvertiser = isPublisher || Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;

  const selectedChannels = formValues?.coverageChannels ?? [];

  const creativeMetrics = Object.entries(CARTER_CREATIVE_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  return (
    <div className={styles.container}>
      <ReportOffsiteChannelSelection
        selectedChannels={selectedChannels}
        enabledChannels={[ChannelCode.CarterDsp]}
        selectedSeats={formValues.seats}
        handleChannelChange={() => {}}
        handleSeatChange={seats => setFieldValue(`${reportType}.seats`, seats)}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Configuration
      </Typography>

      <ReportMetricSelection
        disableMarginTop
        fieldKey={`${reportType}.metrics`}
        selected={formValues?.metrics || []}
        metrics={creativeMetrics}
        errorMessage={errors.CARTER_CREATIVE_LEVEL?.metrics as string}
      />

      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Report Coverage
      </Typography>

      <ReportOffsiteCampaignSelection
        coverAllCampaign={formValues.coverAllCampaign}
        coverageCampaignIds={formValues.coverageCampaignIds}
        handleCampaignSelect={selected => {
          const entities = getFilteredReportAdEntities({
            campaigns: selected,
            adItems: formValues.coverageAdItemIds,
            creatives: formValues.coverageCreativeIds,
          });
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              coverageCampaignIds: selected,
              coverageAdItemIds: entities.adItems,
              coverageCreativeIds: entities.creatives,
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
              coverAllCreative: true,
              coverageCreativeIds: [],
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
        handleAdItemSelect={selected => {
          const entities = getFilteredReportAdEntities({
            campaigns: formValues.coverageCampaignIds,
            adItems: selected,
            creatives: formValues.coverageCreativeIds,
          });
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              coverageCampaignIds: entities.campaigns ?? [],
              coverageAdItemIds: selected,
              coverageCreativeIds: entities.creatives ?? [],
            },
          }));
        }}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              ...getAdvertiserCoverageDefaults(value),
              ...(value === false ? { coverAllAdvertiser: true } : {}),
              coverAllAdItem: value,
              coverageAdItemIds: [],
              coverAllCreative: true,
              coverageCreativeIds: [],
            },
          }));
        }}
      />

      <ReportOffsiteCreativeSelection
        enableBorderTop
        additionalFilters={{
          adItemIds: formValues.coverageAdItemIds?.length
            ? formValues.coverageAdItemIds.map(item => item.id)
            : undefined,
          campaignIds: formValues.coverageCampaignIds?.length
            ? formValues.coverageCampaignIds.map(item => item.id)
            : undefined,
        }}
        coverAllCreatives={formValues.coverAllCreative}
        coverageCreativeIds={formValues.coverageCreativeIds}
        handleCreativeSelect={selected => setFieldValue(`${reportType}.coverageCreativeIds`, selected)}
        handleCoverageChange={value => {
          setValues(prev => ({
            ...prev,
            [reportType]: {
              ...prev[reportType],
              ...getAdvertiserCoverageDefaults(value),
              ...(value === false ? { coverAllAdvertiser: true } : {}),
              coverAllCreative: value,
              coverageCreativeIds: [],
            },
          }));
        }}
      />

      {hasAccessToMultipleAdvertiser &&
        formValues.coverAllCampaign &&
        formValues.coverAllAdItem &&
        formValues.coverAllCreative && (
          <ReportParentAdvertiserSelection enableBorderTop isEditMode={isEditMode} reportType={reportType} />
        )}
    </div>
  );
};

export default ReportCarterCreativeLevel;
