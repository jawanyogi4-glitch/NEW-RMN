import { ReportType, UnifiedCreativeFilters, UnifiedCreativeProjection } from 'types';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUnifiedCreativeListForReport from '@/modules/reporting/helper/unified-creative-list.helper';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';
import ReportRadioGroup from '../report-radio-group.component';
import ReportEntitySelect from '../report-entity-select.component';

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
      <ReportRadioGroup
        label="Creative Coverage"
        tooltip="Should all creatives data be included, or only data from specific creative ?"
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
      {!coverAllCreatives && (
        <ReportEntitySelect<CreativeWithId>
          placeholder="Search Creative"
          columns={columns}
          options={list as CreativeWithId[]}
          selected={coverageCreativeIds}
          loading={loading}
          hasNextPage={hasNextPage}
          getRowLabel={row => row.name ?? String(row.id)}
          onSelectionChange={handleCreativeSelect}
          onSearch={handleSearch}
          onLoadMore={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteCreativeSelection;
