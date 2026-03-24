import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { Campaign, CampaignsQueryVariables, Maybe, ReportType, UserAdvanced, UserType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import CampaignService from '@/services/campaign/campaign.service';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import Field from '@/components/field/field.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';

type CampaignWithId = Campaign & { id: string };

interface IFinancialReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const FinancialReportForm: React.FC<IFinancialReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;
  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const {
    values: { FINANCIAL },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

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
    { key: 'campaignList', campaignFilters, blockAPI: FINANCIAL.coverAllCampaign },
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
      <Field
        required
        label="Grouped Report ?"
        moreInfo="Should the financial report be grouped at Ad Item Level?"
        className={styles.financial_row}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'Yes',
              value: true,
            },
            {
              label: 'No',
              value: false,
            },
          ]}
          value={FINANCIAL.groupedFinancial}
          onValueChange={value => {
            setFieldValue('FINANCIAL.groupedFinancial', value);
          }}
        />
      </Field>
      <Field
        label="Report Coverage"
        errorMessage={errors.FINANCIAL?.coverageCampaignIds as string}
        moreInfo="Should all campaign data be included, or only data from specific campaigns?"
      >
        <ReportRadioGroup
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
          value={FINANCIAL.coverAllCampaign}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              FINANCIAL: {
                ...prev.FINANCIAL,
                coverAllCampaign: value,
                coverageAdvertiserIds: null,
                coverageCampaignIds: [],
                coverAllAdvertiser: value ? true : null,
                coverAllParentAdvertiser: value ? true : null,
                coverageParentAdvertiserIds: [],
              },
            }));
          }}
        />
        {!FINANCIAL.coverAllCampaign && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Campaign',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(campaignData?.totalCount) > Number(campaignList.length)}
              options={campaignList as CampaignWithId[]}
              selectedOptions={FINANCIAL.coverageCampaignIds as CampaignWithId[]}
              onSelectionChange={selected => setFieldValue('FINANCIAL.coverageCampaignIds', selected)}
              handleSearch={search => {
                setCampaignFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    search,
                  },
                }));
              }}
              onScroll={() => {
                setCampaignFilters(prev => ({
                  ...prev,
                  page: Number(prev.page) + 1,
                }));
              }}
            />
          </div>
        )}
      </Field>
      {hasAccess && FINANCIAL.coverAllCampaign && (
        <ReportParentAdvertiserSelection enableBorderTop reportType={ReportType.Financial} isEditMode={isEditMode} />
      )}
    </div>
  );
};

export default FinancialReportForm;
