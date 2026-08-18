import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { Campaign, CampaignsQueryVariables, Maybe, ReportType, UserAdvanced, UserType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { CAMPAIGN_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import CampaignService from '@/services/campaign/campaign.service';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';
import ReportEntitySelect from '../common/report-entity-select.component';

type CampaignWithId = Campaign & { id: string };

interface ICampaignReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const CampaignReportForm: React.FC<ICampaignReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;
  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const {
    values: { CAMPAIGN },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const campaignMetrics = Object.entries(CAMPAIGN_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  const campaignService = useMemo(() => new CampaignService(), []);
  const [campaignFilters, setCampaignFilters] = useState<CampaignsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [campaignList, setCampaignList] = useState<Campaign[]>([]);

  const {
    data: campaignData,
    isLoading,
    isValidating,
  } = useSWR(
    { key: 'campaignList', campaignFilters, blockAPI: CAMPAIGN.coverAllCampaign },
    payload =>
      !payload.blockAPI ? campaignService.getAllCampaign(payload.campaignFilters, { silent: true }) : undefined,
    {
      onSuccess: res => {
        const modifiedData = (res?.content as Campaign[]) || [];
        setCampaignList(prev => (campaignFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue('CAMPAIGN.coverAllAdvertiser', 'true');
    }
  }, [currentUser]);

  const columns = getCreateReportColumns(ReportType.Campaign);

  return (
    <div className={styles.container}>
      <ReportMetricSelection
        fieldKey="CAMPAIGN.metrics"
        selected={CAMPAIGN.metrics}
        metrics={campaignMetrics}
        errorMessage={errors.CAMPAIGN?.metrics as string}
      />
      <div className={styles.field}>
        <ReportRadioGroup
          label="Report Coverage"
          errorMessage={errors.CAMPAIGN?.coverageCampaignIds as string}
          tooltip="Should all campaign data be included, or only data from specific campaigns?"
          options={[
            {
              label: 'All Campaigns',
              value: true,
            },
            {
              label: 'Specific Campaign',
              value: false,
            },
          ]}
          value={CAMPAIGN.coverAllCampaign}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              CAMPAIGN: {
                ...prev.CAMPAIGN,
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
        {!CAMPAIGN.coverAllCampaign && (
          <ReportEntitySelect<CampaignWithId>
            placeholder="Search Campaign"
            columns={columns}
            loading={isLoading || isValidating}
            hasNextPage={Number(campaignData?.totalCount) > Number(campaignList.length)}
            options={campaignList as CampaignWithId[]}
            selected={(CAMPAIGN.coverageCampaignIds as CampaignWithId[]) ?? []}
            getRowLabel={row => row.name ?? String(row.id)}
            onSelectionChange={selected => setFieldValue('CAMPAIGN.coverageCampaignIds', selected)}
            onSearch={search => {
              setCampaignFilters(prev => ({
                ...prev,
                page: 1,
                filters: {
                  ...prev.filters,
                  search,
                },
              }));
            }}
            onLoadMore={() => {
              setCampaignFilters(prev => ({
                ...prev,
                page: Number(prev.page) + 1,
              }));
            }}
          />
        )}
      </div>
      {hasAccess && CAMPAIGN.coverAllCampaign && (
        <ReportParentAdvertiserSelection enableBorderTop isEditMode={isEditMode} reportType={ReportType.Campaign} />
      )}
    </div>
  );
};

export default CampaignReportForm;
