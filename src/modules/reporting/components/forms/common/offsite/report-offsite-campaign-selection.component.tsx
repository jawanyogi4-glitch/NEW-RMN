import { TabularAutocomplete } from 'shyftlabs-dsl';
import { ReportType, UnifiedCampaign, UnifiedCampaignFilters } from 'types';
import Field from '@/components/field/field.component';
import useUnifiedCampaignListForReport from '@/modules/reporting/helper/unified-campaign-list.helper';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';
import ReportRadioGroup from '../report-radio-group.component';

interface IReportOffsiteCampaignSelection {
  coverAllCampaign?: boolean;
  campaignFilters?: UnifiedCampaignFilters;
  coverageCampaignIds?: Array<CampaignWithId>;
  handleCampaignSelect: (item: Array<CampaignWithId>) => void;
  handleCoverageChange: (item: boolean) => void;
}

type CampaignWithId = UnifiedCampaign & { id: string };

const ReportOffsiteCampaignSelection: React.FC<IReportOffsiteCampaignSelection> = props => {
  const {
    coverAllCampaign,
    coverageCampaignIds = [],
    campaignFilters = {},
    handleCoverageChange,
    handleCampaignSelect,
  } = props;

  const { list, loading, hasNextPage, handleSearch, handleScroll } = useUnifiedCampaignListForReport({
    filters: campaignFilters,
    invokeAPI: !coverAllCampaign,
  });
  const columns = getCreateReportColumns(ReportType.UnifiedCampaign);

  return (
    <div className={styles.container}>
      <Field
        label="Campaign Coverage"
        moreInfo="Should all campaign data be included, or only data from specific campaigns?"
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Campaigns',
              value: true,
            },
            {
              label: 'Specific Campaign',
              value: false,
            },
          ]}
          value={!!coverAllCampaign}
          onValueChange={handleCoverageChange}
        />
      </Field>
      {!coverAllCampaign && (
        <TabularAutocomplete
          inputProps={{
            placeholder: 'Search Campaign',
          }}
          enableRowSelection
          columns={columns}
          loading={loading}
          hasNextPage={hasNextPage}
          options={list as CampaignWithId[]}
          selectedOptions={coverageCampaignIds}
          onSelectionChange={handleCampaignSelect}
          handleSearch={handleSearch}
          onScroll={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteCampaignSelection;
