import { TabularAutocomplete } from 'shyftlabs-dsl';
import { ReportType, UnifiedCreativeFilters, UnifiedCreativeProjection } from 'types';
import Field from '@/components/field/field.component';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUnifiedCreativeListForReport from '@/modules/reporting/helper/unified-creative-list.helper';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';
import ReportRadioGroup from '../report-radio-group.component';

interface IReportOffsiteCreativeSelection {
  enableBorderTop?: boolean;
  additionalFilters?: UnifiedCreativeFilters;
  coverAllCreatives?: boolean;
  coverageCreativeIds?: Array<CreativeWithId>;
  handleCreativeSelect: (item: Array<CreativeWithId>) => void;
  handleCoverageChange: (item: boolean) => void;
}

type CreativeWithId = UnifiedCreativeProjection & { id: string };

const ReportOffsiteCreativeSelection: React.FC<IReportOffsiteCreativeSelection> = props => {
  const {
    coverAllCreatives,
    coverageCreativeIds = [],
    additionalFilters = {},
    handleCoverageChange,
    handleCreativeSelect,
    enableBorderTop = false,
  } = props;

  const { list, loading, hasNextPage, handleSearch, handleScroll } = useUnifiedCreativeListForReport({
    filters: additionalFilters,
    invokeAPI: !coverAllCreatives,
  });

  const columns = getCreateReportColumns(ReportType.UnifiedCreative);

  return (
    <div className={styles.container} data-enable-border-top={enableBorderTop}>
      <Field
        label="Creative Coverage"
        moreInfo="Should all creatives data be included, or only data from specific creative ?"
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Creatives',
              value: true,
            },
            {
              label: 'Specific Creative',
              value: false,
            },
          ]}
          value={!!coverAllCreatives}
          onValueChange={handleCoverageChange}
        />
      </Field>
      {!coverAllCreatives && (
        <TabularAutocomplete
          inputProps={{
            placeholder: 'Search Creative',
          }}
          enableRowSelection
          columns={columns}
          loading={loading}
          hasNextPage={hasNextPage}
          options={list as CreativeWithId[]}
          selectedOptions={coverageCreativeIds}
          onSelectionChange={handleCreativeSelect}
          handleSearch={handleSearch}
          onScroll={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteCreativeSelection;
