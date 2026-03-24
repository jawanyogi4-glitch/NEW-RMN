import React, { useState } from 'react';
import { Typography, carterColors, DataTable, TabularAutocomplete, CarterMultiSelect } from 'shyftlabs-dsl';
import { Campaign } from 'types';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { DATE_FORMAT } from '@/common/constants';
import { ExportState } from '../container/campaign-export.container';
import useCampaignExportData from '../hooks/campaign-export-data.hook';
import styles from '../styles/campaign-selection-table.module.scss';
import { getCampaignTableColumns } from '../helpers/bulk-export-column.helper';

interface CampaignSelectionTableProps {
  exportState: ExportState;
  onExportStateChange: (state: Partial<ExportState>) => void;
}
type CampaignWithId = Campaign & { id: string };
const CampaignSelectionTableComponent: React.FC<CampaignSelectionTableProps> = ({
  exportState,
  onExportStateChange,
}) => {
  const {
    isLoading: isAdvertiserLoading,
    advertiserList,
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown();

  const [advertiserIds, setAdvertiserIds] = useState<AdvertiserDropDownItem[]>([]);

  const {
    campaigns,
    loading,
    hasNexPage,
    handleSearch: handleCampaignSearch,
    handleScroll: handleCampaignScroll,
    handleFilterChange: handleCampaignFilterChange,
  } = useCampaignExportData();

  const handleResetCampaign = () => {
    onExportStateChange?.({ selectedCampaigns: [] });
  };

  const handleAddCampaign = (campaigns: Campaign[]) => {
    onExportStateChange({ selectedCampaigns: campaigns });
  };

  const handleRemoveCampaign = (campaignId: string) => {
    onExportStateChange({
      selectedCampaigns: exportState?.selectedCampaigns.filter(data => data.id !== campaignId) ?? [],
    });
  };

  const searchColumns = getCampaignTableColumns();
  const selectedColumns = getCampaignTableColumns({ handleRemoveCampaign });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.title_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-800']}>
            Export Complete Campaigns
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-800']}>
            Export all linked ad items and creatives
          </Typography>
        </div>
      </div>
      <div className={styles.filter_container}>
        <Typography>Filter selection by</Typography>
        <div className={styles.filter_wrapper}>
          <div className={styles.option_wrapper}>
            <CarterMultiSelect
              placeholder="Select Advertisers"
              options={advertiserList}
              value={advertiserIds}
              loading={isAdvertiserLoading}
              handleSearch={handleAdvertiserSearch}
              handleScroll={handleAdvertiserScroll}
              filterOptions={option => option}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              renderItem={item => <Typography trimLength={30}>{item.label}</Typography>}
              onChange={(_e, selected) => {
                setAdvertiserIds(selected as AdvertiserDropDownItem[]);
                handleCampaignFilterChange({
                  advertiserIds: Number(selected?.length)
                    ? selected?.map(item => Number((item as { value: string }).value))
                    : undefined,
                });
                handleResetCampaign();
              }}
              maxLength={256}
            />
          </div>
          <div className={styles.option_wrapper}>
            <DateRangeFilter
              onDateChange={e => {
                handleCampaignFilterChange({
                  startDateFilter: e?.startDate
                    ? e.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
                    : undefined,
                  endDateFilter: e?.endDate
                    ? e.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
                    : undefined,
                });
              }}
              withoutUTCConversion
            />
          </div>
        </div>
      </div>
      <div className={styles.content}>
        <Typography variant="body-regular" color={carterColors['text-800']}>
          Select campaigns
        </Typography>
        <TabularAutocomplete
          options={campaigns as CampaignWithId[]}
          selectedOptions={exportState.selectedCampaigns as CampaignWithId[]}
          loading={loading}
          columns={searchColumns as any}
          showHeader={true}
          hideChips={true}
          handleSearch={handleCampaignSearch}
          onScroll={handleCampaignScroll}
          mode="multiple"
          onSelectionChange={handleAddCampaign}
          hasNextPage={hasNexPage}
          enableRowSelection={true}
          testId="campaign-search-input"
          inputProps={{
            placeholder: 'Search and select ad campaigns required.',
          }}
          fallbackContent={
            !loading && campaigns.length === 0 ? (
              <div className={styles.no_campaigns_container}>
                <Typography variant="body-medium" color={carterColors['text-800']}>
                  No campaigns found
                </Typography>
                <Typography variant="caption-regular" color={carterColors['text-600']}>
                  Try adjusting your search terms.
                </Typography>
              </div>
            ) : null
          }
        />

        {/* Selected Campaigns */}
        {exportState.selectedCampaigns.length > 0 ? (
          <div className={styles.table_wrapper}>
            <DataTable
              data={exportState.selectedCampaigns}
              columns={selectedColumns}
              loading={false}
              fixedColumns={{ left: 0, right: 0 }}
              enableColumnHiding={false}
            />
          </div>
        ) : (
          <div className={styles.empty_state}>
            <Typography variant="body-regular" color={carterColors['text-300']}>
              No campaigns selected. Use search above to find and select campaigns.
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default CampaignSelectionTableComponent;
