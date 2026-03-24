import { useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { AdSlot, GetAdSlotsQueryVariables, Platform, ReportType } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { INVENTORY_KEYWORD_METRIC_OPTIONS } from '@/modules/reporting/constants/reportingConstants';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import PageTypeService from '@/services/page-type/page-type.service';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import {
  AD_UNIT_RADIO_LIST,
  INVENTORY_AD_TYPE_LIST,
  INVENTORY_AD_TYPE_RADIO,
  INVENTORY_PAGE_TYPE_RADIO,
  PLATFORM_RADIO_LIST,
} from '@/modules/reporting/helper/create-report.helper';
import Field from '@/components/field/field.component';
import { convertToTitleCase } from '@/common/helpers';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import ReportMetricSelection from '../common/report-metric-selection.component';
import styles from '../../../styles/forms/types/report-inventory-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportCheckboxGroup from '../common/report-checkbox-group.component';

type AdSlotWithId = AdSlot & { id: string };

const InventoryKeywordsReportForm: React.FC = () => {
  const {
    values: { INVENTORY_KEYWORD_CATEGORY },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const [platformList, setPlatformList] = useState<Array<{ label: string; value: Platform }>>([]);

  const platformService = useMemo(() => new PlatformService(), []);

  useSWR({ key: 'platform-list' }, () => platformService.getPlatforms(), {
    onSuccess: response => {
      if (response.content.length) {
        const platforms =
          response.content.map(item => ({ label: item?.name as string, value: item as Platform })) ?? [];
        setPlatformList(platforms);
        if (INVENTORY_KEYWORD_CATEGORY.coverAllPlatform && !INVENTORY_KEYWORD_CATEGORY.coveragePlatformIds?.length) {
          setFieldValue('INVENTORY_KEYWORD_CATEGORY.coveragePlatformIds', response.content ?? []);
        }
      }
    },
  });

  const inventoryMetrics = Object.entries(INVENTORY_KEYWORD_METRIC_OPTIONS).map(([label, value]) => ({ label, value }));

  const pageTypeService = useMemo(() => new PageTypeService(), []);
  const adSlotService = useMemo(() => new AdSlotService(), []);

  const [adSlotFilters, setAdSlotFilters] = useState<GetAdSlotsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [adSlotList, setAdSlotList] = useState<AdSlot[]>([]);

  const {
    data: adSlotData,
    isLoading,
    isValidating,
  } = useSWR(
    { key: 'ad-slot-list', adSlotFilters, blockAPI: INVENTORY_KEYWORD_CATEGORY.coverAllInventory },
    payload => (!payload.blockAPI ? adSlotService.getAllAdSlots(payload.adSlotFilters, { silent: true }) : undefined),
    {
      onSuccess: res => {
        const modifiedData = (res?.data.adSlots.content as AdSlot[]) || [];
        setAdSlotList(prev => (adSlotFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const { data: pageTypeData } = useSWR(
    {
      key: 'page-type-mappings',
      platformId: INVENTORY_KEYWORD_CATEGORY.coveragePlatformIds,
    },
    payload =>
      pageTypeService.getPageTypeList({
        filters: {
          platformIds:
            Number(payload.platformId?.length) > 0 ? payload.platformId?.map(item => item.id as string) : undefined,
        },
      }),
  );

  const handleRadioGroupCheckChange = (checked: boolean, type: 'platform' | 'ad-type' | 'page-type') => {
    if (type === 'platform') {
      setValues(prev => ({
        ...prev,
        INVENTORY_KEYWORD_CATEGORY: {
          ...prev.INVENTORY_KEYWORD_CATEGORY,
          coverAllPlatform: checked,
          coveragePlatformIds: checked ? platformList.map(item => item.value) : [],
          coveragePageTypes: [],
        },
      }));
    } else if (type === 'ad-type') {
      setValues(prev => ({
        ...prev,
        INVENTORY_KEYWORD_CATEGORY: {
          ...prev.INVENTORY_KEYWORD_CATEGORY,
          coverageAdTypes: checked ? INVENTORY_AD_TYPE_LIST.map(item => item.value) : [],
          coveragePageTypes: [],
        },
      }));
    } else {
      setValues(prev => ({
        ...prev,
        INVENTORY_KEYWORD_CATEGORY: {
          ...prev.INVENTORY_KEYWORD_CATEGORY,
          coveragePageTypes: checked ? pageTypeOptions.map(item => item.value) : [],
        },
      }));
    }
  };

  const handleCheckboxGroupChange = (list: any[], type: 'platform' | 'ad-type' | 'page-type') => {
    if (type === 'platform') {
      setValues(prev => ({
        ...prev,
        INVENTORY_KEYWORD_CATEGORY: {
          ...prev.INVENTORY_KEYWORD_CATEGORY,
          coverAllPlatform: list.length === platformList.length,
          coveragePlatformIds: list,
          coveragePageTypes: [],
        },
      }));
    } else if (type === 'ad-type') {
      setValues(prev => ({
        ...prev,
        INVENTORY_KEYWORD_CATEGORY: {
          ...prev.INVENTORY_KEYWORD_CATEGORY,
          coverageAdTypes: list,
          coveragePageTypes: [],
        },
      }));
    } else {
      setValues(prev => ({
        ...prev,
        INVENTORY_KEYWORD_CATEGORY: {
          ...prev.INVENTORY_KEYWORD_CATEGORY,
          coveragePageTypes: list,
        },
      }));
    }
  };

  const pageTypeOptions =
    pageTypeData?.pageTypeMappingsWithDistinctNames?.map(item => ({
      label: convertToTitleCase(item as string),
      value: item as string,
    })) ?? [];

  const columns = getCreateReportColumns(ReportType.Inventory);

  return (
    <div className={styles.container}>
      <Field required label="Grouped Report ?" moreInfo="Should the inventory keywords and category report be grouped?">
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
          value={INVENTORY_KEYWORD_CATEGORY.groupedInventoryKeywordCategory}
          onValueChange={value => {
            setFieldValue('INVENTORY_KEYWORD_CATEGORY.groupedInventoryKeywordCategory', value);
          }}
        />
      </Field>
      <ReportMetricSelection
        fieldKey="INVENTORY_KEYWORD_CATEGORY.metrics"
        errorMessage={errors.INVENTORY_KEYWORD_CATEGORY?.metrics as string}
        selected={INVENTORY_KEYWORD_CATEGORY.metrics}
        metrics={inventoryMetrics}
      />
      <Field
        label="Report Coverage"
        required
        moreInfo="To include all inventory data or just data of specific ad units"
        errorMessage={errors.INVENTORY_KEYWORD_CATEGORY?.coverageAdSlotIds as string}
      >
        <ReportRadioGroup
          options={AD_UNIT_RADIO_LIST}
          value={INVENTORY_KEYWORD_CATEGORY.coverAllInventory}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              INVENTORY_KEYWORD_CATEGORY: {
                ...prev.INVENTORY_KEYWORD_CATEGORY,
                coverAllInventory: value,
                coverAllPlatform: null,
                coverageAdSlotIds: [],
                coverageAdTypes: [],
                coveragePageTypes: [],
                coveragePlatformIds: [],
              },
            }));
          }}
        />
        {!INVENTORY_KEYWORD_CATEGORY.coverAllInventory && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Ad Unit',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(adSlotData?.data.adSlots?.totalCount) > Number(adSlotList.length)}
              options={adSlotList as AdSlotWithId[]}
              selectedOptions={INVENTORY_KEYWORD_CATEGORY.coverageAdSlotIds as AdSlotWithId[]}
              onSelectionChange={selected => setFieldValue('INVENTORY_KEYWORD_CATEGORY.coverageAdSlotIds', selected)}
              handleSearch={name => {
                setAdSlotFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    name,
                  },
                }));
              }}
              onScroll={() => {
                setAdSlotFilters(prev => ({
                  ...prev,
                  page: Number(prev.page) + 1,
                }));
              }}
            />
          </div>
        )}
      </Field>
      {INVENTORY_KEYWORD_CATEGORY.coverAllInventory && (
        <div className={styles.configuration}>
          <Field
            label="Platforms"
            required
            errorMessage={errors.INVENTORY_KEYWORD_CATEGORY?.coveragePlatformIds as string}
          >
            <ReportCheckboxGroup
              options={platformList}
              selected={INVENTORY_KEYWORD_CATEGORY.coveragePlatformIds ?? []}
              HeaderComponent={() => (
                <ReportRadioGroup
                  options={PLATFORM_RADIO_LIST}
                  value={INVENTORY_KEYWORD_CATEGORY.coverAllPlatform}
                  onValueChange={checked => handleRadioGroupCheckChange(checked, 'platform')}
                />
              )}
              onCheckboxChange={list => handleCheckboxGroupChange(list, 'platform')}
            />
          </Field>
          <Field label="Ad Type" required errorMessage={errors.INVENTORY_KEYWORD_CATEGORY?.coverageAdTypes as string}>
            <ReportCheckboxGroup
              options={INVENTORY_AD_TYPE_LIST}
              selected={INVENTORY_KEYWORD_CATEGORY.coverageAdTypes ?? []}
              HeaderComponent={() => (
                <ReportRadioGroup
                  options={INVENTORY_AD_TYPE_RADIO}
                  value={INVENTORY_KEYWORD_CATEGORY.coverageAdTypes?.length === INVENTORY_AD_TYPE_LIST.length}
                  onValueChange={checked => handleRadioGroupCheckChange(checked, 'ad-type')}
                />
              )}
              onCheckboxChange={list => handleCheckboxGroupChange(list, 'ad-type')}
            />
          </Field>
          <Field
            label="Page Type"
            required
            moreInfo="Only selected page types will be compiled into the report"
            errorMessage={errors.INVENTORY_KEYWORD_CATEGORY?.coveragePageTypes as string}
          >
            <ReportCheckboxGroup
              options={pageTypeOptions}
              selected={INVENTORY_KEYWORD_CATEGORY.coveragePageTypes ?? []}
              HeaderComponent={() => (
                <ReportRadioGroup
                  options={INVENTORY_PAGE_TYPE_RADIO}
                  value={INVENTORY_KEYWORD_CATEGORY.coveragePageTypes?.length === pageTypeOptions.length}
                  onValueChange={checked => handleRadioGroupCheckChange(checked, 'page-type')}
                />
              )}
              onCheckboxChange={list => handleCheckboxGroupChange(list, 'page-type')}
            />
          </Field>
        </div>
      )}
    </div>
  );
};

export default InventoryKeywordsReportForm;
