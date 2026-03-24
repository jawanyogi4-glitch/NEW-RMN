import { useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { ReportType, YieldGroupResponse, YieldGroupsQueryVariables } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { INVENTORY_AD_TYPE_LIST } from '@/modules/reporting/helper/create-report.helper';
import { INVENTORY_AD_TYPE_RADIO } from '@/modules/reporting/helper/create-report.helper';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import Field from '@/components/field/field.component';
import YieldService from '@/services/yield/yield.service';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportCheckboxGroup from '../common/report-checkbox-group.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';

type YieldGroupWithId = YieldGroupResponse & { id: string };

interface IYieldGroupReportForm {}

const YieldGroupReportForm: React.FC<IYieldGroupReportForm> = () => {
  const {
    values: { YIELD_GROUP },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const yieldGroupService = useMemo(() => new YieldService(), []);
  const [yieldGroupFilters, setYieldGroupFilters] = useState<YieldGroupsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [yieldGroupList, setYieldGroupList] = useState<YieldGroupResponse[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'yieldGroupList', yieldGroupFilters, blockAPI: YIELD_GROUP.coverAllYieldGroup },
    payload =>
      !payload.blockAPI ? yieldGroupService.getAllYields(payload.yieldGroupFilters, { silent: true }) : undefined,
    {
      onSuccess: res => {
        const modifiedData = (res?.content as []) || [];
        setYieldGroupList(prev => (yieldGroupFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const handleRadioGroupCheckChange = (checked: boolean) => {
    setValues(prev => ({
      ...prev,
      YIELD_GROUP: {
        ...prev.YIELD_GROUP,
        coverageAdTypes: checked ? INVENTORY_AD_TYPE_LIST.map(item => item.value) : [],
        coverageYieldGroupIds: [],
      },
    }));
  };

  const handleCheckboxGroupChange = (list: any[]) => {
    setValues(prev => ({
      ...prev,
      YIELD_GROUP: {
        ...prev.YIELD_GROUP,
        coverageAdTypes: list,
        coverageYieldGroupIds: [],
      },
    }));
  };

  const columns = getCreateReportColumns(ReportType.AdItem);

  return (
    <div className={styles.container} data-enable-margin-top>
      <Field
        label="Report Coverage"
        moreInfo="Should all ad item data be included, or only data from specific ad items?"
        errorMessage={errors.AD_ITEM?.coverageAdItemIds as string}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Yield Groups',
              value: true,
            },
            {
              label: 'Specific Yield Groups',
              value: false,
            },
          ]}
          value={YIELD_GROUP.coverAllYieldGroup}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              YIELD_GROUP: {
                ...prev.YIELD_GROUP,
                coverageAdTypes: value ? INVENTORY_AD_TYPE_LIST.map(item => item.value) : null,
                coverAllYieldGroup: value,
                coverageYieldGroupIds: [],
              },
            }));
          }}
        />
        <div className={styles.fields_container}>
          {YIELD_GROUP.coverAllYieldGroup && (
            <Field label="Ad Type" required errorMessage={errors.INVENTORY?.coverageAdTypes as string}>
              <ReportCheckboxGroup
                options={INVENTORY_AD_TYPE_LIST}
                selected={YIELD_GROUP.coverageAdTypes ?? []}
                HeaderComponent={() => (
                  <ReportRadioGroup
                    options={INVENTORY_AD_TYPE_RADIO}
                    value={YIELD_GROUP.coverageAdTypes?.length === INVENTORY_AD_TYPE_LIST.length}
                    onValueChange={handleRadioGroupCheckChange}
                  />
                )}
                onCheckboxChange={handleCheckboxGroupChange}
              />
            </Field>
          )}
        </div>
        {!YIELD_GROUP.coverAllYieldGroup && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Yield Group',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(data?.totalCount) > Number(yieldGroupList.length)}
              options={yieldGroupList as YieldGroupWithId[]}
              selectedOptions={YIELD_GROUP.coverageYieldGroupIds as YieldGroupWithId[]}
              onSelectionChange={selected => setFieldValue('YIELD_GROUP.coverageYieldGroupIds', selected)}
              handleSearch={search => {
                setYieldGroupFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    search,
                  },
                }));
              }}
              onScroll={() => {
                setYieldGroupFilters(prev => ({
                  ...prev,
                  page: Number(prev.page) + 1,
                }));
              }}
            />
          </div>
        )}
      </Field>
    </div>
  );
};

export default YieldGroupReportForm;
