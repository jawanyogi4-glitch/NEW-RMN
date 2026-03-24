import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { AdItem, AdItemsQueryVariables, Maybe, ReportType, UserAdvanced, UserType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { SHARE_OF_VOICE_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import Field from '@/components/field/field.component';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';

type AdItemWithId = AdItem & { id: string };

interface IShareOfVoiceReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const ShareOfVoiceReportForm: React.FC<IShareOfVoiceReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;
  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const {
    values: { SHARE_OF_VOICE },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const adItemMetrics = Object.entries(SHARE_OF_VOICE_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  const adItemService = useMemo(() => new AdItemService(), []);
  const [adItemFilters, setAdItemFilters] = useState<AdItemsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [adItemList, setAdItemList] = useState<AdItem[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'adItemList-share-of-voice', adItemFilters, blockAPI: SHARE_OF_VOICE.coverAllAdItem },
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
      setFieldValue('SHARE_OF_VOICE.coverAllAdvertiser', 'true');
    }
  }, [currentUser]);

  const columns = getCreateReportColumns(ReportType.AdItem);

  return (
    <div className={styles.container} data-enable-margin-top>
      <Field required label="Grouped Report ?" moreInfo="Should the share of voice report be grouped?">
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
          value={SHARE_OF_VOICE.groupedShareOfVoice}
          onValueChange={value => {
            setFieldValue('SHARE_OF_VOICE.groupedShareOfVoice', value);
          }}
        />
      </Field>
      <ReportMetricSelection
        disableMarginTop
        fieldKey="SHARE_OF_VOICE.metrics"
        selected={SHARE_OF_VOICE.metrics}
        metrics={adItemMetrics}
        errorMessage={errors.SHARE_OF_VOICE?.metrics as string}
      />
      <Field
        label="Report Coverage"
        moreInfo="Should all ad item data be included, or only data from specific ad items?"
        errorMessage={errors.SHARE_OF_VOICE?.coverageAdItemIds as string}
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
          value={SHARE_OF_VOICE.coverAllAdItem}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              SHARE_OF_VOICE: {
                ...prev.SHARE_OF_VOICE,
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
        {!SHARE_OF_VOICE.coverAllAdItem && (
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
              selectedOptions={SHARE_OF_VOICE.coverageAdItemIds as AdItemWithId[]}
              onSelectionChange={selected => setFieldValue('SHARE_OF_VOICE.coverageAdItemIds', selected)}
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
      {hasAccess && SHARE_OF_VOICE.coverAllAdItem && (
        <ReportParentAdvertiserSelection enableBorderTop reportType={ReportType.ShareOfVoice} isEditMode={isEditMode} />
      )}
    </div>
  );
};

export default ShareOfVoiceReportForm;
