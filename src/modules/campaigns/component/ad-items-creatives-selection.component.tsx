import React, { useMemo, useState } from 'react';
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
    selectAllLoading: adItemsSelectAllLoading,
    totalCount: adItemsTotalCount,
    searchQuery: adItemSearchQuery,
    handleAddAdItems,
    handleRemoveAdItem,
    handleAdItemSearchChange,
    handleAdItemScroll,
    fetchAllAdItems,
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
    selectAllLoading: creativesSelectAllLoading,
    totalCount: creativesTotalCount,
    searchQuery: creativeSearchQuery,
    handleAddCreatives,
    handleRemoveCreative,
    handleCreativeSearchChange,
    handleCreativeScroll,
    fetchAllCreatives,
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

  const adItemsAllSelected = adItemsTotalCount > 0 && exportState.selectedAdItems.length >= adItemsTotalCount;
  const adItemsSomeSelected =
    exportState.selectedAdItems.length > 0 && exportState.selectedAdItems.length < adItemsTotalCount;

  const hasActiveFilters = useMemo(
    () =>
      campaignIds.length > 0 ||
      advertiserIds.length > 0 ||
      selectedDate.startDate !== null ||
      selectedDate.endDate !== null,
    [campaignIds, advertiserIds, selectedDate],
  );

  const handleSelectAllAdItems = async () => {
    if (adItemsAllSelected) {
      onExportStateChange({ selectedAdItems: [] });
    } else {
      const allItems = await fetchAllAdItems();
      onExportStateChange({ selectedAdItems: allItems });
    }
  };

  const handleClearAdItems = () => {
    onExportStateChange({ selectedAdItems: [] });
  };

  const creativesAllSelected = creativesTotalCount > 0 && exportState.selectedCreatives.length >= creativesTotalCount;
  const creativesSomeSelected =
    exportState.selectedCreatives.length > 0 && exportState.selectedCreatives.length < creativesTotalCount;

  const handleSelectAllCreatives = async () => {
    if (creativesAllSelected) {
      onExportStateChange({ selectedCreatives: [] });
    } else {
      const allItems = await fetchAllCreatives();
      onExportStateChange({ selectedCreatives: allItems });
    }
  };

  const handleClearCreatives = () => {
    onExportStateChange({ selectedCreatives: [] });
  };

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
              {hasActiveFilters && (
                <div className={styles.selection_header}>
                  <div className={styles.selection_header_left}>
                    <CarterCheckbox
                      checked={adItemsAllSelected}
                      indeterminate={adItemsSomeSelected}
                      onChange={handleSelectAllAdItems}
                      disabled={adItemsTotalCount === 0 || adItemsSelectAllLoading}
                    />
                    <Typography variant="body-regular" color={carterColors['text-800']}>
                      Select Ad item
                    </Typography>
                  </div>
                  {adItemsTotalCount > 0 && (
                    <div className={styles.select_all_row}>
                      <Typography variant="caption-regular" color={carterColors['text-600']}>
                        {adItemsTotalCount} ad item{adItemsTotalCount !== 1 ? 's' : ''} found
                        {exportState.selectedAdItems.length > 0 && ` · ${exportState.selectedAdItems.length} selected`}
                      </Typography>
                      <button
                        className={styles.select_all_button}
                        onClick={handleSelectAllAdItems}
                        type="button"
                        disabled={adItemsSelectAllLoading}
                      >
                        <Typography variant="caption-semibold" color={carterColors['brand-600']}>
                          {adItemsSelectAllLoading
                            ? 'Loading...'
                            : adItemsAllSelected
                            ? 'Deselect All'
                            : `Select All (${adItemsTotalCount})`}
                        </Typography>
                      </button>
                    </div>
                  )}
                  {exportState.selectedAdItems.length > 0 && (
                    <button className={styles.clear_button} onClick={handleClearAdItems} type="button">
                      <Typography variant="caption-semibold" color={carterColors['brand-600']}>
                        Clear selection ({exportState.selectedAdItems.length})
                      </Typography>
                    </button>
                  )}
                </div>
              )}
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
              {hasActiveFilters && (
                <div className={styles.selection_header}>
                  <div className={styles.selection_header_left}>
                    <CarterCheckbox
                      checked={creativesAllSelected}
                      indeterminate={creativesSomeSelected}
                      onChange={handleSelectAllCreatives}
                      disabled={creativesTotalCount === 0 || creativesSelectAllLoading}
                    />
                    <Typography variant="body-regular" color={carterColors['text-800']}>
                      Select Creatives
                    </Typography>
                  </div>
                  {creativesTotalCount > 0 && (
                    <div className={styles.select_all_row}>
                      <Typography variant="caption-regular" color={carterColors['text-600']}>
                        {creativesTotalCount} creative{creativesTotalCount !== 1 ? 's' : ''} found
                        {exportState.selectedCreatives.length > 0 &&
                          ` · ${exportState.selectedCreatives.length} selected`}
                      </Typography>
                      <button
                        className={styles.select_all_button}
                        onClick={handleSelectAllCreatives}
                        type="button"
                        disabled={creativesSelectAllLoading}
                      >
                        <Typography variant="caption-semibold" color={carterColors['brand-600']}>
                          {creativesSelectAllLoading
                            ? 'Loading...'
                            : creativesAllSelected
                            ? 'Deselect All'
                            : `Select All (${creativesTotalCount})`}
                        </Typography>
                      </button>
                    </div>
                  )}
                  {exportState.selectedCreatives.length > 0 && (
                    <button className={styles.clear_button} onClick={handleClearCreatives} type="button">
                      <Typography variant="caption-semibold" color={carterColors['brand-600']}>
                        Clear selection ({exportState.selectedCreatives.length})
                      </Typography>
                    </button>
                  )}
                </div>
              )}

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
