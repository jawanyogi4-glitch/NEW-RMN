import { ReportType } from 'types';
import useUnifiedDealListForReport from '@/modules/reporting/helper/unified-deal-list.helper';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import ReportRadioGroup from '../report-radio-group.component';
import ReportEntitySelect from '../report-entity-select.component';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';

interface IReportOffsiteDealSelection {
  enableBorderTop?: boolean;
  coverAllDeals?: boolean;
  coverageDealIds?: Array<{ id: string }>;
  handleDealIdSelect: (item: Array<{ id: string }>) => void;
  handleCoverageChange: (item: boolean) => void;
}

const ReportOffsiteDealSelection: React.FC<IReportOffsiteDealSelection> = props => {
  const { enableBorderTop, coverAllDeals, coverageDealIds = [], handleDealIdSelect, handleCoverageChange } = props;

  const { list, loading, hasNextPage, handleSearch, handleScroll } = useUnifiedDealListForReport({
    invokeAPI: !coverAllDeals,
  });

  const columns = getCreateReportColumns(ReportType.Deal);

  return (
    <div className={styles.container} data-enable-border-top={enableBorderTop}>
      <ReportRadioGroup
        label="Deal Coverage"
        tooltip="Should all deal data be included, or only data from specific deals ?"
        options={[
          {
            label: 'All Deal Ids',
            value: true,
          },
          {
            label: 'Specific Deal ID',
            value: false,
          },
        ]}
        value={!!coverAllDeals}
        onValueChange={handleCoverageChange}
      />

      {!coverAllDeals && (
        <ReportEntitySelect<{ id: string }>
          placeholder="Search Deal"
          columns={columns}
          options={list}
          selected={coverageDealIds}
          loading={loading}
          hasNextPage={hasNextPage}
          getRowLabel={row => String(row.id)}
          onSelectionChange={handleDealIdSelect}
          onSearch={handleSearch}
          onLoadMore={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteDealSelection;
