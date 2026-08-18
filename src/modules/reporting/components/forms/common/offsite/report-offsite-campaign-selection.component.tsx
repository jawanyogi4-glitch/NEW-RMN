import { ReportType, UnifiedCampaign, UnifiedCampaignFilters } from 'types';
import useUnifiedCampaignListForReport from '@/modules/reporting/helper/unified-campaign-list.helper';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import styles from '../../../../styles/forms/common/report-coverage-selection.module.scss';
import ReportRadioGroup from '../report-radio-group.component';
import ReportEntitySelect from '../report-entity-select.component';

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
      <ReportRadioGroup
        label="Campaign Coverage"
        tooltip="Should all campaign data be included, or only data from specific campaigns?"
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
      {!coverAllCampaign && (
        <ReportEntitySelect<CampaignWithId>
          placeholder="Search Campaign"
          columns={columns}
          options={list as CampaignWithId[]}
          selected={coverageCampaignIds}
          loading={loading}
          hasNextPage={hasNextPage}
          getRowLabel={row => row.name ?? String(row.id)}
          onSelectionChange={handleCampaignSelect}
          onSearch={handleSearch}
          onLoadMore={handleScroll}
        />
      )}
    </div>
  );
};

export default ReportOffsiteCampaignSelection;
