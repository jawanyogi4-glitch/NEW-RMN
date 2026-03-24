import { useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { ReportType, SupplySidePlatformResponse, SupplySidePlatformsQueryVariables } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import Field from '@/components/field/field.component';
import { INVENTORY_AD_TYPE_LIST, INVENTORY_AD_TYPE_RADIO } from '@/modules/reporting/helper/create-report.helper';
import YieldService from '@/services/yield/yield.service';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportCheckboxGroup from '../common/report-checkbox-group.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';

type SSPGroupWithId = SupplySidePlatformResponse & { id: string };

interface ISSPGroupReportForm {}

const SSPGroupReportForm: React.FC<ISSPGroupReportForm> = () => {
  const {
    values: { SUPPLY_SIDE_PLATFORM_PROVIDER },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const yieldGroupService = useMemo(() => new YieldService(), []);
  const [sspGroupFilters, setSspGroupFilters] = useState<SupplySidePlatformsQueryVariables>({
    page: 1,
    pageSize: 10,
  });

  const [sspGroupList, setSspGroupList] = useState<SSPGroupWithId[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'sspGroupList', sspGroupFilters, blockAPI: SUPPLY_SIDE_PLATFORM_PROVIDER.coverAllSSP },
    payload =>
      !payload.blockAPI ? yieldGroupService.getAllSSPs(payload.sspGroupFilters, { silent: true }) : undefined,
    {
      onSuccess: res => {
        const modifiedData = (res?.content as []) || [];
        setSspGroupList(prev => (sspGroupFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const handleRadioGroupCheckChange = (checked: boolean) => {
    setValues(prev => ({
      ...prev,
      SUPPLY_SIDE_PLATFORM_PROVIDER: {
        ...prev.SUPPLY_SIDE_PLATFORM_PROVIDER,
        coverageAdTypes: checked ? INVENTORY_AD_TYPE_LIST.map(item => item.value) : [],
        coverageSSPIds: [],
      },
    }));
  };

  const handleCheckboxGroupChange = (list: any[]) => {
    setValues(prev => ({
      ...prev,
      SUPPLY_SIDE_PLATFORM_PROVIDER: {
        ...prev.SUPPLY_SIDE_PLATFORM_PROVIDER,
        coverageSSPIds: [],
        coverageAdTypes: list,
      },
    }));
  };

  const columns = getCreateReportColumns(ReportType.SupplySidePlatformProvider);

  return (
    <div className={styles.container} data-enable-margin-top>
      <Field
        label="Report Coverage"
        moreInfo="Should all SSP Group data be included, or only data from specific SSP Groups?"
        errorMessage={errors.SUPPLY_SIDE_PLATFORM_PROVIDER?.coverageSSPIds as string}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All SSP Groups',
              value: true,
            },
            {
              label: 'Specific SSP Groups',
              value: false,
            },
          ]}
          value={SUPPLY_SIDE_PLATFORM_PROVIDER.coverAllSSP}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              SUPPLY_SIDE_PLATFORM_PROVIDER: {
                ...prev.SUPPLY_SIDE_PLATFORM_PROVIDER,
                coverageAdTypes: value ? INVENTORY_AD_TYPE_LIST.map(item => item.value) : null,
                coverAllSSP: value,
                coverageSSPIds: [],
              },
            }));
          }}
        />
        <div className={styles.fields_container}>
          {SUPPLY_SIDE_PLATFORM_PROVIDER.coverAllSSP && (
            <Field
              label="Ad Type"
              required
              errorMessage={errors.SUPPLY_SIDE_PLATFORM_PROVIDER?.coverageAdTypes as string}
            >
              <ReportCheckboxGroup
                options={INVENTORY_AD_TYPE_LIST}
                selected={SUPPLY_SIDE_PLATFORM_PROVIDER.coverageAdTypes ?? []}
                HeaderComponent={() => (
                  <ReportRadioGroup
                    options={INVENTORY_AD_TYPE_RADIO}
                    value={SUPPLY_SIDE_PLATFORM_PROVIDER.coverageAdTypes?.length === INVENTORY_AD_TYPE_LIST.length}
                    onValueChange={handleRadioGroupCheckChange}
                  />
                )}
                onCheckboxChange={handleCheckboxGroupChange}
              />
            </Field>
          )}
        </div>
        {!SUPPLY_SIDE_PLATFORM_PROVIDER.coverAllSSP && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search SSP Group',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(data?.totalCount) > Number(sspGroupList.length)}
              options={sspGroupList as SSPGroupWithId[]}
              labelKey="sspName"
              selectedOptions={SUPPLY_SIDE_PLATFORM_PROVIDER.coverageSSPIds as SSPGroupWithId[]}
              onSelectionChange={selected => setFieldValue('SUPPLY_SIDE_PLATFORM_PROVIDER.coverageSSPIds', selected)}
              handleSearch={search => {
                setSspGroupFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    search,
                  },
                }));
              }}
              onScroll={() => {
                setSspGroupFilters(prev => ({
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

export default SSPGroupReportForm;
