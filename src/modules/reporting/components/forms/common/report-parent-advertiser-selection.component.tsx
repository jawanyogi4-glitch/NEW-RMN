import { TabularAutocomplete } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { IReportParentAdvertiserSelection, AdvertiserWithId, TReportForm } from '@/modules/reporting/helper/report';
import Field from '@/components/field/field.component';
import {
  useAdvertiserListForReportForm,
  useParentCompanyListForReportForm,
} from '@/modules/reporting/helper/report-advertiser.helper';
import styles from '../../../styles/forms/common/report-advertiser-selection.module.scss';
import ReportRadioGroup from './report-radio-group.component';

const ReportParentAdvertiserSelection: React.FC<IReportParentAdvertiserSelection> = props => {
  const { reportType, isEditMode, enableBorderTop = false } = props;

  const { errors, values, setValues } = useFormikContext<TReportForm>();

  const { coverAllParentAdvertiser, coverageParentAdvertiserIds, coverAllAdvertiser, coverageAdvertiserIds } =
    values[reportType];

  const parentHelper = useParentCompanyListForReportForm({
    isAPIEnabled: !coverAllParentAdvertiser && !isEditMode,
  });

  const advertiserHelper = useAdvertiserListForReportForm({
    isAPIEnabled: !!coverAllParentAdvertiser && !coverAllAdvertiser,
  });

  const handleParentCoverageChange = (value: boolean) => {
    setValues(prev => ({
      ...prev,
      [reportType]: {
        ...prev[reportType],
        coverAllParentAdvertiser: value,
        coverageParentAdvertiserIds: [],
        coverAllAdvertiser: value,
        coverageAdvertiserIds: [],
      },
    }));
  };

  const handleAdvertiserCoverageChange = (value: boolean) => {
    setValues(prev => ({
      ...prev,
      [reportType]: {
        ...prev[reportType],
        coverAllParentAdvertiser: true,
        coverageParentAdvertiserIds: [],
        coverAllAdvertiser: value,
        coverageAdvertiserIds: value ? null : [],
      },
    }));
  };

  return (
    <div className={styles.container} data-enable-border-top={enableBorderTop}>
      {!isEditMode && (
        <>
          <Field
            label="Select Parent Advertiser"
            moreInfo="To include data from all parent advertisers or just from specific parent advertisers?"
          >
            <ReportRadioGroup
              options={[
                {
                  label: 'All Parent Advertiser',
                  value: true,
                },
                {
                  label: 'Specific Parent Advertiser',
                  value: false,
                },
              ]}
              value={!!coverAllParentAdvertiser}
              onValueChange={handleParentCoverageChange}
            />
            {!coverAllParentAdvertiser && (
              <div className={styles.search_container}>
                <TabularAutocomplete
                  inputProps={{
                    placeholder: 'Search Parent Companies',
                  }}
                  enableRowSelection
                  loading={parentHelper.isLoading}
                  options={parentHelper.list}
                  columns={parentHelper.columns}
                  hasNextPage={parentHelper.hasNextPage}
                  selectedOptions={coverageParentAdvertiserIds ?? []}
                  onSelectionChange={selected =>
                    setValues(prev => ({
                      ...prev,
                      [reportType]: {
                        ...prev[reportType],
                        coverageParentAdvertiserIds: selected,
                        coverageAdvertiserIds: parentHelper.getAdvertisers(selected),
                      },
                    }))
                  }
                  handleSearch={parentHelper.handleSearch}
                  onScroll={parentHelper.handleScroll}
                />
              </div>
            )}
          </Field>
          <div className={styles.divider} />
        </>
      )}

      <Field
        label="Select Advertiser"
        moreInfo="To include data from all advertisers or just from specific advertisers?"
        errorMessage={coverAllParentAdvertiser ? errors[reportType]?.coverageAdvertiserIds : undefined}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Advertisers',
              value: true,
            },
            {
              label: 'Specific Advertisers',
              value: false,
            },
          ]}
          value={!!coverAllAdvertiser}
          onValueChange={handleAdvertiserCoverageChange}
          disabled={!coverAllParentAdvertiser}
        />
        {!coverAllAdvertiser && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Advertisers',
                disabled: !coverAllParentAdvertiser,
              }}
              enableRowSelection
              loading={advertiserHelper.isLoading}
              columns={advertiserHelper.columns}
              hasNextPage={advertiserHelper.hasNextPage}
              selectedOptions={coverageAdvertiserIds as AdvertiserWithId[]}
              options={advertiserHelper.list}
              onSelectionChange={selected => {
                setValues(prev => ({
                  ...prev,
                  [reportType]: {
                    ...prev[reportType],
                    coverageAdvertiserIds: selected,
                  },
                }));
              }}
              handleSearch={advertiserHelper.handleSearch}
              onScroll={advertiserHelper.handleScroll}
            />
          </div>
        )}
      </Field>
    </div>
  );
};

export default ReportParentAdvertiserSelection;
