import { TabularAutocomplete } from 'shyftlabs-dsl';
import { ReportType } from 'types';
import Field from '@/components/field/field.component';
import useUnifiedDealListForReport from '@/modules/reporting/helper/unified-deal-list.helper';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import ReportRadioGroup from '../report-radio-group.component';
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
      <Field label="Deal Coverage" moreInfo="Should all deal data be included, or only data from specific deals ?">
        <ReportRadioGroup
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
      </Field>

      {!coverAllDeals && (
        <TabularAutocomplete
          inputProps={{
            placeholder: 'Search Deal',
          }}
          enableRowSelection
          columns={columns}
          loading={loading}
          labelKey="id"
          hasNextPage={hasNextPage}
          options={list}
          selectedOptions={coverageDealIds}
          onSelectionChange={handleDealIdSelect}
          handleSearch={handleSearch}
          onScroll={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteDealSelection;
