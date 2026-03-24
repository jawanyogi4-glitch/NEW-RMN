import React, { useState } from 'react';
import {
  Typography,
  carterColors,
  DataTable,
  TabularAutocomplete,
  CarterSwitch,
  CarterCheckbox,
  CarterMultiSelect,
} from 'shyftlabs-dsl';
import { Moment } from 'moment';
import { AdItem, Campaign, Creative } from 'types';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { ExportState } from '../container/campaign-export.container';
import useAdItemsExportData from '../hooks/ad-items-export-data.hook';
import useCreativesExportData from '../hooks/creatives-export-data.hook';
import styles from '../styles/ad-items-creatives-selection.module.scss';
import { getAdItemTableColumns, getCreativeTableColumns } from '../helpers/bulk-export-column.helper';
import useCampaignExportData from '../hooks/campaign-export-data.hook';

interface AdItemsCreativesSelectionProps {
  exportState: ExportState;
  onExportStateChange: (state: Partial<ExportState>) => void;
}
type AdItemWithId = AdItem & { id: string };
type CreativeWithId = Creative & { id: string };

const AdItemsCreativesSelectionComponent: React.FC<AdItemsCreativesSelectionProps> = ({
  exportState,
  onExportStateChange,
}) => {
  const [advertiserIds, setAdvertiserIds] = useState<AdvertiserDropDownItem[]>([]);
  const [campaignIds, setCampaignIds] = useState<Campaign[]>([]);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });

  const {
    isLoading: isAdvertiserLoading,
    advertiserList,
    handleScroll: handleAdvertiserScroll,
    handleSearch,
  } = useAdvertiserForDropdown();

  const {
    campaigns: campaignList,
    loading: isCampaignLoading,
    handleSearch: handleCampaignSearch,
    handleScroll: handleCampaignScroll,
  } = useCampaignExportData();

  // Fetch ad items data
  const {
    adItems,
    removeFilter,
    loading: adItemsLoading,
    totalCount: adItemsTotalCount,
    searchQuery: adItemSearchQuery,
    handleAddAdItems,
    handleRemoveAdItem,
    handleAdItemSearchChange,
    handleAdItemScroll,
  } = useAdItemsExportData({
    campaignIds,
    advertiserIds,
    selectedDate,
    exportState,
    onExportStateChange,
  });

  // Fetch creatives data (optionally filtered by selected ad items)
  const {
    creatives,
    removeFilter: removeCreativeFilter,
    loading: creativesLoading,
    totalCount: creativesTotalCount,
    searchQuery: creativeSearchQuery,
    handleAddCreatives,
    handleRemoveCreative,
    handleCreativeSearchChange,
    handleCreativeScroll,
  } = useCreativesExportData({
    campaignIds,
    advertiserIds,
    selectedDate,
    exportState,
    onExportStateChange,
  });

  // Ad Items columns
  const adItemSearchColumns = getAdItemTableColumns();
  const selectedAdItemColumns = getAdItemTableColumns({ handleRemoveAdItem });

  // Creative columns
  const creativeSearchColumns = getCreativeTableColumns();
  const selectedCreativeColumns = getCreativeTableColumns({ handleRemoveCreative });

  return (
    <div className={styles.container}>
      {/* Filter Options */}
      <div className={styles.filter_container}>
        <Typography>Filter selection by</Typography>
        <div className={styles.filter_wrapper}>
          <div className={styles.option_wrapper}>
            <CarterMultiSelect
              placeholder="Select Campaigns"
              options={campaignList}
              value={campaignIds}
              loading={isCampaignLoading}
              handleSearch={handleCampaignSearch}
              handleScroll={handleCampaignScroll}
              filterOptions={option => option}
              isOptionEqualToValue={(opt, val) => opt.id === val.id}
              renderItem={item => <Typography trimLength={30}>{item.name}</Typography>}
              onChange={(_e, selected) => {
                setCampaignIds(selected as Campaign[]);
                removeFilter();
                removeCreativeFilter();
              }}
              maxLength={256}
            />
          </div>
          <div className={styles.option_wrapper}>
            <CarterMultiSelect
              placeholder="Select Advertisers"
              options={advertiserList}
              value={advertiserIds}
              loading={isAdvertiserLoading}
              handleSearch={(text: string) => {
                handleSearch(text);
              }}
              handleScroll={handleAdvertiserScroll}
              filterOptions={option => option}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              renderItem={item => <Typography trimLength={30}>{item.label}</Typography>}
              onChange={(_e, selected) => {
                setAdvertiserIds(selected as AdvertiserDropDownItem[]);
                removeFilter();
                removeCreativeFilter();
              }}
              maxLength={256}
            />
          </div>
          <div className={styles.option_wrapper}>
            <DateRangeFilter
              withoutUTCConversion
              onDateChange={e => {
                setSelectedDate(e);
                removeFilter();
                removeCreativeFilter();
              }}
            />
          </div>
        </div>
      </div>

      <div className={styles.divider} />

      {/* Export Ad Items Section */}
      <div className={styles.export_section}>
        <div className={styles.export_header}>
          <CarterSwitch
            id="export-ad-items"
            checked={exportState.exportAdItems}
            onChange={e => onExportStateChange({ exportAdItems: e.target.checked })}
          />
          <Typography variant="body-large-semibold" color={carterColors['text-800']}>
            Export Ad item
          </Typography>
        </div>

        {exportState.exportAdItems && (
          <div className={styles.export_content}>
            <div className={styles.export_divider} />
            <div className={styles.selection_content}>
              <Typography variant="body-regular" color={carterColors['text-800']}>
                Select Ad item
              </Typography>

              <TabularAutocomplete
                options={adItems as AdItemWithId[]}
                selectedOptions={exportState.selectedAdItems as AdItemWithId[]}
                loading={adItemsLoading}
                columns={adItemSearchColumns as any}
                showHeader={true}
                hideChips={true}
                handleSearch={handleAdItemSearchChange}
                onScroll={handleAdItemScroll}
                mode="multiple"
                onSelectionChange={handleAddAdItems}
                hasNextPage={adItemsTotalCount > adItems.length}
                enableRowSelection={true}
                testId="ad-item-search-input"
                inputProps={{
                  placeholder: 'Search and select ad item',
                }}
                fallbackContent={
                  adItemSearchQuery && !adItemsLoading && adItems.length === 0 ? (
                    <div className={styles.no_items_container}>
                      <Typography variant="body-medium" color={carterColors['text-800']}>
                        No ad items found
                      </Typography>
                      <Typography variant="caption-regular" color={carterColors['text-600']}>
                        Try adjusting your search terms.
                      </Typography>
                    </div>
                  ) : null
                }
              />

              <Typography variant="body-regular" color={carterColors['text-800']}>
                {adItemsTotalCount} Ad Items found
              </Typography>

              {exportState.selectedAdItems.length > 0 && (
                <div className={styles.table_wrapper}>
                  <DataTable
                    data={exportState.selectedAdItems}
                    columns={selectedAdItemColumns}
                    loading={false}
                    fixedColumns={{ left: 0, right: 0 }}
                    enableColumnHiding={false}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Export Creatives Section */}
      <div className={styles.export_section}>
        <div className={styles.export_header}>
          <CarterSwitch
            id="export-creatives"
            checked={exportState.exportCreatives}
            onChange={e => onExportStateChange({ exportCreatives: e.target.checked, selectedCreatives: [] })}
          />
          <Typography variant="body-large-semibold" color={carterColors['text-800']}>
            Export Creatives
          </Typography>
        </div>

        {exportState.exportCreatives && (
          <div className={styles.export_content}>
            <div className={styles.export_divider} />
            <div className={styles.selection_content}>
              <Typography variant="body-regular" color={carterColors['text-800']}>
                Select Creatives
              </Typography>

              <TabularAutocomplete
                options={creatives as CreativeWithId[]}
                selectedOptions={exportState.selectedCreatives as CreativeWithId[]}
                loading={creativesLoading}
                columns={creativeSearchColumns as any}
                showHeader={true}
                hideChips={true}
                handleSearch={handleCreativeSearchChange}
                onScroll={handleCreativeScroll}
                mode="multiple"
                onSelectionChange={handleAddCreatives}
                hasNextPage={creativesTotalCount > creatives.length}
                enableRowSelection={true}
                testId="creative-search-input"
                inputProps={{
                  placeholder: 'Search and select creatives',
                }}
                fallbackContent={
                  creativeSearchQuery && !creativesLoading && creatives.length === 0 ? (
                    <div className={styles.no_items_container}>
                      <Typography variant="body-medium" color={carterColors['text-800']}>
                        No creatives found
                      </Typography>
                      <Typography variant="caption-regular" color={carterColors['text-600']}>
                        Try adjusting your search terms.
                      </Typography>
                    </div>
                  ) : null
                }
              />

              <Typography variant="body-regular" color={carterColors['text-800']}>
                {creativesTotalCount} Creatives found
              </Typography>
              {/* Filter creatives by selected ad items checkbox */}
              {exportState.exportAdItems && exportState.selectedAdItems.length > 0 && (
                <div className={styles.filter_checkbox}>
                  <CarterCheckbox
                    checked={exportState.filterCreativesByAdItems}
                    onChange={({ target }) => {
                      removeCreativeFilter();
                      onExportStateChange({ filterCreativesByAdItems: target.checked, selectedCreatives: [] });
                    }}
                  />
                  <Typography variant="body-regular" color={carterColors['text-800']}>
                    Filter creatives by selected Ad items
                  </Typography>
                </div>
              )}

              {exportState.selectedCreatives.length > 0 && (
                <div className={styles.table_wrapper}>
                  <DataTable
                    data={exportState.selectedCreatives}
                    columns={selectedCreativeColumns}
                    loading={false}
                    fixedColumns={{ left: 0, right: 0 }}
                    enableColumnHiding={false}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdItemsCreativesSelectionComponent;
