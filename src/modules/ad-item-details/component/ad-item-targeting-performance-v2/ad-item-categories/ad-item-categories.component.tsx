import React from 'react';
import { AdItem, AdItemTargetingPerformance } from 'types';
import { Button, ColumnDef, DataTable, PriorityFilters, SearchInput, Tooltip, Typography } from 'shyftlabs-dsl';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import useAdItemCategoriesTargetingPerformance from '@/modules/ad-item-details/helper/targeting-performance/ad-item-categories-targeting-performance.helper';
import { BID_MULTIPLIER_GROUP_BY_NOTICE } from '@/modules/ad-item-details/helper/targeting-performance/ad-item-targeting-performance.constants';
import { TARGETING_PERFORMANCE_TYPE_OPTIONS } from '@/common/picker-options';
import InfoBar from '@/components/info-bar/info-bar.component';
import { Box } from '@/lib/material-ui';
import TargetingPerformanceHeader from '../shared/targeting-performance-header/targeting-performance-header.component';
import TargetingPerformanceOverview from '../shared/targeting-performance-overview/targeting-performance-overview.component';
import TargetingPerformanceHeatmap from '../shared/targeting-performance-heatmap/targeting-performance-heatmap.component';
import BidMultiplierDialog from '../../bid-multiplier-dialog/bid-multiplier-dialog';
import styles from './ad-item-categories.module.scss';

const AdItemCategories: React.FC = () => {
  const { adItem, refetchAdItemDetails } = useAdItemDetailsView();

  const { perfDimensions, overview, heatmap, list, filters, bidMultiplier, refetchAll } =
    useAdItemCategoriesTargetingPerformance({
      adItem: adItem as AdItem,
    });

  const handleBidMultiplierSuccess = async () => {
    bidMultiplier.clearSelection();
    await Promise.all([refetchAll(), refetchAdItemDetails()]);
  };

  return (
    <div className={styles.container}>
      <TargetingPerformanceHeader title="Categories" onToggleFilter={perfDimensions.handleChange} />

      <div className={styles.content_container}>
        <div className={styles.overview_section}>
          <TargetingPerformanceOverview data={overview.data} type="categories" />
        </div>

        <div className={styles.heatmap_section}>
          <TargetingPerformanceHeatmap data={heatmap.data} type="categories" />
        </div>
      </div>

      <div className={styles.divider} />

      <div className={styles.body_container}>
        <Box className={styles.table_header}>
          <Typography verticalPadding="8px" variant="body-large-semibold">
            Category Listing
          </Typography>
          {bidMultiplier.isBidMultiplierFeatureVisible && (
            <Tooltip
              placement="top"
              title={bidMultiplier.isBidMultiplierButtonDisabled ? 'Select a Category to add a multiplier' : undefined}
            >
              <span>
                <Button
                  label="Bid Multiplier"
                  variant="secondary"
                  disabled={bidMultiplier.isBidMultiplierButtonDisabled}
                  onClick={bidMultiplier.handleBidMultiplierClick}
                />
              </span>
            </Tooltip>
          )}
        </Box>
        <div className={styles.filter_container}>
          <SearchInput
            placeholder={list.showBidMultiplierListing ? 'Search for Categories' : 'Search'}
            key="category-search-input"
            initialValue={filters.search.value ?? ''}
            onSearch={filters.search.onChange}
          />
          <PriorityFilters
            key={filters.matchingType.selected?.value}
            mode="single"
            placeholder="Targeting Type"
            initialValue={filters.matchingType.selected}
            onChange={value => filters.matchingType.onChange(value?.value)}
            options={TARGETING_PERFORMANCE_TYPE_OPTIONS}
          />
          <PriorityFilters
            key={filters.groupBy.selected?.value}
            mode="single"
            placeholder={filters.groupBy.selected?.value ? 'Expand By' : 'Group By'}
            initialValue={filters.groupBy.selected}
            options={filters.groupBy.options}
            onChange={filters.groupBy.onChange}
          />
          <PriorityFilters
            key={perfDimensions.activeType}
            mode="multiple"
            placeholder="Creative"
            loading={filters.creatives.loading}
            initialValue={filters.creatives.selected ?? []}
            onSearch={filters.creatives.handleSearch}
            onScroll={filters.creatives.handleScroll}
            onChange={filters.creatives.onChange}
            options={filters.creatives?.list}
          />
        </div>
      </div>

      {bidMultiplier.showGroupByUnavailableNotice && <InfoBar message={BID_MULTIPLIER_GROUP_BY_NOTICE} hideShadow />}

      <DataTable
        enableColumnHiding={false}
        fixedColumns={{ left: 1, right: 0 }}
        columns={list.columns as ColumnDef<AdItemTargetingPerformance>[]}
        loading={list.loading}
        data={list.data}
        pagination={list.pagination}
        onPaginationChange={list.handlePagination}
        {...(bidMultiplier.isBidMultiplierFeatureVisible && {
          enableRowSelection: bidMultiplier.enableRowSelection,
          renderActionButton: bidMultiplier.renderTableActionButton,
          selectionCount: bidMultiplier.selectionCount,
        })}
      />

      <BidMultiplierDialog
        open={bidMultiplier.isBidMultiplierDialogOpen}
        onClose={bidMultiplier.handleBidMultiplierClose}
        selectedRows={bidMultiplier.selectedRowsData}
        adItemId={adItem?.id as string}
        goalBid={adItem?.goalTarget ?? 0}
        scope={bidMultiplier.scope}
        onSuccess={handleBidMultiplierSuccess}
      />
    </div>
  );
};

export default AdItemCategories;
