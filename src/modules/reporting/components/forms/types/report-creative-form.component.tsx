import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { Creative, CreativesQueryVariables, Maybe, ReportType, UserAdvanced, UserType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { CREATIVE_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import CreativeService from '@/services/creative/creative.service';
import Field from '@/components/field/field.component';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';

type CreativeWithId = Creative & { id: string };

interface ICreativeReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const CreativeReportForm: React.FC<ICreativeReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;
  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const {
    values: { CREATIVE },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const creativeMetrics = Object.entries(CREATIVE_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  const creativeService = useMemo(() => new CreativeService(), []);
  const [creativeFilters, setCreativeFilters] = useState<CreativesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [creativeList, setCreativeList] = useState<Creative[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'creativeList', creativeFilters, blockAPI: CREATIVE.coverAllCreative },
    payload =>
      !payload.blockAPI ? creativeService.getCreatives(payload.creativeFilters, { silent: true }) : undefined,
    {
      onSuccess: res => {
        const modifiedData = (res?.content as Creative[]) || [];
        setCreativeList(prev => (creativeFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue('CREATIVE.coverAllAdvertiser', 'true');
    }
  }, [currentUser]);

  const columns = getCreateReportColumns(ReportType.Creative);

  return (
    <div className={styles.container}>
      <ReportMetricSelection
        fieldKey="CREATIVE.metrics"
        errorMessage={errors.CREATIVE?.metrics as string}
        selected={CREATIVE.metrics}
        metrics={creativeMetrics}
      />
      <Field
        label="Report Coverage"
        moreInfo="Should all creative data be included, or only data from specific creatives?"
        errorMessage={errors.CREATIVE?.coverageCreativeIds as string}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Creatives',
              value: true,
            },
            {
              label: 'Specific Creatives',
              value: false,
            },
          ]}
          value={CREATIVE.coverAllCreative}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              CREATIVE: {
                ...prev.CREATIVE,
                coverAllCreative: value,
                coverAllAdvertiser: value ? true : null,
                coverageCreativeIds: [],
                coverageAdvertiserIds: null,
                coverAllParentAdvertiser: value ? true : null,
                coverageParentAdvertiserIds: [],
              },
            }));
          }}
        />
        {!CREATIVE.coverAllCreative && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Creative',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(data?.totalCount) > Number(creativeList.length)}
              options={creativeList as CreativeWithId[]}
              selectedOptions={CREATIVE.coverageCreativeIds as CreativeWithId[]}
              onSelectionChange={selected => setFieldValue('CREATIVE.coverageCreativeIds', selected)}
              handleSearch={search => {
                setCreativeFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    search,
                  },
                }));
              }}
              onScroll={() => {
                setCreativeFilters(prev => ({
                  ...prev,
                  page: Number(prev.page) + 1,
                }));
              }}
            />
          </div>
        )}
      </Field>
      {hasAccess && CREATIVE.coverAllCreative && (
        <ReportParentAdvertiserSelection enableBorderTop reportType={ReportType.Creative} isEditMode={isEditMode} />
      )}
    </div>
  );
};

export default CreativeReportForm;
