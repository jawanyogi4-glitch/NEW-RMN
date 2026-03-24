import { TabularAutocomplete } from 'shyftlabs-dsl';
import { ReportType, UnifiedAdItemCriteria, UnifiedAdItemProjection } from 'types';
import Field from '@/components/field/field.component';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUnifiedAdItemListForReport from '@/modules/reporting/helper/unified-ad-item-list.helper';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';
import ReportRadioGroup from '../report-radio-group.component';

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
      <Field
        label="Ad Item Coverage"
        moreInfo="Should all ad item data be included, or only data from specific ad-items ?"
      >
        <ReportRadioGroup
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
      </Field>
      {!coverAllAdItem && (
        <TabularAutocomplete
          inputProps={{
            placeholder: 'Search Ad Item',
          }}
          enableRowSelection
          columns={columns}
          loading={loading}
          hasNextPage={hasNextPage}
          options={list as AdItemWithId[]}
          selectedOptions={coverageAdItemIds}
          onSelectionChange={handleAdItemSelect}
          handleSearch={handleSearch}
          onScroll={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteAdItemSelection;
