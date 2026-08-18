import { useFormikContext } from 'formik';
import { IReportParentAdvertiserSelection, AdvertiserWithId, TReportForm } from '@/modules/reporting/helper/report';
import {
  useAdvertiserListForReportForm,
  useParentCompanyListForReportForm,
} from '@/modules/reporting/helper/report-advertiser.helper';
import styles from '../../../styles/forms/common/report-advertiser-selection.module.scss';
import ReportRadioGroup from './report-radio-group.component';
import ReportEntitySelect from './report-entity-select.component';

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
          <div className={styles.field}>
            <ReportRadioGroup
              label="Select Parent Advertiser"
              tooltip="To include data from all parent advertisers or just from specific parent advertisers?"
              options={[
                { label: 'All Parent Advertiser', value: true },
                { label: 'Specific Parent Advertiser', value: false },
              ]}
              value={!!coverAllParentAdvertiser}
              onValueChange={handleParentCoverageChange}
            />
            {!coverAllParentAdvertiser && (
              <ReportEntitySelect
                placeholder="Search Parent Companies"
                data-testid="reporting-parent-company-select"
                columns={parentHelper.columns}
                options={parentHelper.list}
                selected={coverageParentAdvertiserIds ?? []}
                loading={parentHelper.isLoading}
                hasNextPage={parentHelper.hasNextPage}
                getRowLabel={row => row.name ?? String(row.id)}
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
                onSearch={parentHelper.handleSearch}
                onLoadMore={parentHelper.handleScroll}
              />
            )}
          </div>
          <div className={styles.divider} />
        </>
      )}

      <div className={styles.field}>
        <ReportRadioGroup
          label="Select Advertiser"
          tooltip="To include data from all advertisers or just from specific advertisers?"
          errorMessage={coverAllParentAdvertiser ? (errors[reportType]?.coverageAdvertiserIds as string) : undefined}
          options={[
            { label: 'All Advertisers', value: true },
            { label: 'Specific Advertisers', value: false },
          ]}
          value={!!coverAllAdvertiser}
          onValueChange={handleAdvertiserCoverageChange}
          disabled={!coverAllParentAdvertiser}
        />
        {!coverAllAdvertiser && (
          <ReportEntitySelect<AdvertiserWithId>
            placeholder="Search Advertisers"
            data-testid="reporting-advertiser-select"
            columns={advertiserHelper.columns}
            options={advertiserHelper.list}
            selected={(coverageAdvertiserIds as AdvertiserWithId[]) ?? []}
            loading={advertiserHelper.isLoading}
            hasNextPage={advertiserHelper.hasNextPage}
            disabled={!coverAllParentAdvertiser}
            getRowLabel={row => row.name ?? String(row.id)}
            onSelectionChange={selected => {
              setValues(prev => ({
                ...prev,
                [reportType]: {
                  ...prev[reportType],
                  coverageAdvertiserIds: selected,
                },
              }));
            }}
            onSearch={advertiserHelper.handleSearch}
            onLoadMore={advertiserHelper.handleScroll}
          />
        )}
      </div>
    </div>
  );
};

export default ReportParentAdvertiserSelection;
