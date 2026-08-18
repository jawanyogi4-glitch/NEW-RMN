import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { Creative, CreativesQueryVariables, Maybe, ReportType, UserAdvanced, UserType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { CREATIVE_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import CreativeService from '@/services/creative/creative.service';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';
import ReportEntitySelect from '../common/report-entity-select.component';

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
      <div className={styles.field}>
        <ReportRadioGroup
          label="Report Coverage"
          tooltip="Should all creative data be included, or only data from specific creatives?"
          errorMessage={errors.CREATIVE?.coverageCreativeIds as string}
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
          <ReportEntitySelect<CreativeWithId>
            placeholder="Search Creative"
            columns={columns}
            loading={isLoading || isValidating}
            hasNextPage={Number(data?.totalCount) > Number(creativeList.length)}
            options={creativeList as CreativeWithId[]}
            selected={(CREATIVE.coverageCreativeIds as CreativeWithId[]) ?? []}
            getRowLabel={row => row.name ?? String(row.id)}
            onSelectionChange={selected => setFieldValue('CREATIVE.coverageCreativeIds', selected)}
            onSearch={search => {
              setCreativeFilters(prev => ({
                ...prev,
                page: 1,
                filters: {
                  ...prev.filters,
                  search,
                },
              }));
            }}
            onLoadMore={() => {
              setCreativeFilters(prev => ({
                ...prev,
                page: Number(prev.page) + 1,
              }));
            }}
          />
        )}
      </div>
      {hasAccess && CREATIVE.coverAllCreative && (
        <ReportParentAdvertiserSelection enableBorderTop reportType={ReportType.Creative} isEditMode={isEditMode} />
      )}
    </div>
  );
};

export default CreativeReportForm;
