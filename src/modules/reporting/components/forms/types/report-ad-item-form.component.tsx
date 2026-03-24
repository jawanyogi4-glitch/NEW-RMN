import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { AdItem, AdItemsQueryVariables, Maybe, ReportType, UserAdvanced, UserType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { CAMPAIGN_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import Field from '@/components/field/field.component';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';

type AdItemWithId = AdItem & { id: string };

interface IAdItemReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const AdItemReportForm: React.FC<IAdItemReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;
  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const {
    values: { AD_ITEM },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const adItemMetrics = Object.entries(CAMPAIGN_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  const adItemService = useMemo(() => new AdItemService(), []);
  const [adItemFilters, setAdItemFilters] = useState<AdItemsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [adItemList, setAdItemList] = useState<AdItem[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'adItemList', adItemFilters, blockAPI: AD_ITEM.coverAllAdItem },
    payload => (!payload.blockAPI ? adItemService.getAdItems(payload.adItemFilters, { silent: true }) : undefined),
    {
      onSuccess: res => {
        const modifiedData = (res?.data?.adItems.content as AdItem[]) || [];
        setAdItemList(prev => (adItemFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue('AD_ITEM.coverAllAdvertiser', 'true');
    }
  }, [currentUser]);

  const columns = getCreateReportColumns(ReportType.AdItem);

  return (
    <div className={styles.container}>
      <ReportMetricSelection
        fieldKey="AD_ITEM.metrics"
        selected={AD_ITEM.metrics}
        metrics={adItemMetrics}
        errorMessage={errors.AD_ITEM?.metrics as string}
      />
      <Field
        label="Report Coverage"
        moreInfo="Should all ad item data be included, or only data from specific ad items?"
        errorMessage={errors.AD_ITEM?.coverageAdItemIds as string}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Ad Items',
              value: true,
            },
            {
              label: 'Specific Ad Items',
              value: false,
            },
          ]}
          value={AD_ITEM.coverAllAdItem}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              AD_ITEM: {
                ...prev.AD_ITEM,
                coverAllAdItem: value,
                coverAllAdvertiser: value ? true : null,
                coverageAdItemIds: [],
                coverageAdvertiserIds: null,
                coverAllParentAdvertiser: value ? true : null,
                coverageParentAdvertiserIds: [],
              },
            }));
          }}
        />
        {!AD_ITEM.coverAllAdItem && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Ad Item',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(data?.data?.adItems.totalCount) > Number(adItemList.length)}
              options={adItemList as AdItemWithId[]}
              selectedOptions={AD_ITEM.coverageAdItemIds as AdItemWithId[]}
              onSelectionChange={selected => setFieldValue('AD_ITEM.coverageAdItemIds', selected)}
              handleSearch={search => {
                setAdItemFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    search,
                  },
                }));
              }}
              onScroll={() => {
                setAdItemFilters(prev => ({
                  ...prev,
                  page: Number(prev.page) + 1,
                }));
              }}
            />
          </div>
        )}
      </Field>
      {hasAccess && AD_ITEM.coverAllAdItem && (
        <ReportParentAdvertiserSelection enableBorderTop reportType={ReportType.AdItem} isEditMode={isEditMode} />
      )}
    </div>
  );
};

export default AdItemReportForm;
