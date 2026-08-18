import { ReportType, UnifiedAdItemCriteria, UnifiedAdItemProjection } from 'types';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUnifiedAdItemListForReport from '@/modules/reporting/helper/unified-ad-item-list.helper';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';
import ReportRadioGroup from '../report-radio-group.component';
import ReportEntitySelect from '../report-entity-select.component';

interface IReportOffsiteAdItemSelection {
  enableBorderTop?: boolean;
  additionalFilters?: UnifiedAdItemCriteria;
  coverAllAdItem?: boolean;
  coverageAdItemIds?: Array<AdItemWithId>;
  handleAdItemSelect: (item: Array<AdItemWithId>) => void;
  handleCoverageChange: (item: boolean) => void;
}

type AdItemWithId = UnifiedAdItemProjection & { id: string };

const ReportOffsiteAdItemSelection: React.FC<IReportOffsiteAdItemSelection> = props => {
  const {
    coverAllAdItem,
    coverageAdItemIds = [],
    additionalFilters = {},
    handleCoverageChange,
    handleAdItemSelect,
    enableBorderTop = false,
  } = props;

  const { list, loading, hasNextPage, handleSearch, handleScroll } = useUnifiedAdItemListForReport({
    filters: additionalFilters,
    invokeAPI: !coverAllAdItem,
  });

  const columns = getCreateReportColumns(ReportType.UnifiedAdItem);

  return (
    <div className={styles.container} data-enable-border-top={enableBorderTop}>
      <ReportRadioGroup
        label="Ad Item Coverage"
        tooltip="Should all ad item data be included, or only data from specific ad-items ?"
        options={[
          {
            label: 'All Ad Items',
            value: true,
          },
          {
            label: 'Specific Ad Item',
            value: false,
          },
        ]}
        value={!!coverAllAdItem}
        onValueChange={handleCoverageChange}
      />
      {!coverAllAdItem && (
        <ReportEntitySelect<AdItemWithId>
          placeholder="Search Ad Item"
          columns={columns}
          options={list as AdItemWithId[]}
          selected={coverageAdItemIds}
          loading={loading}
          hasNextPage={hasNextPage}
          getRowLabel={row => row.name ?? String(row.id)}
          onSelectionChange={handleAdItemSelect}
          onSearch={handleSearch}
          onLoadMore={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteAdItemSelection;
