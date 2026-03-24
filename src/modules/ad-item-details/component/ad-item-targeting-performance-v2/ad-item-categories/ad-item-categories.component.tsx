import React from 'react';
import { AdItem, AdItemTargetingPerformance } from 'types';
import { DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import useAdItemCategoriesTargetingPerformance from '@/modules/ad-item-details/helper/targeting-performance/ad-item-categories-targeting-performance.helper';
import { TARGETING_PERFORMANCE_TYPE_OPTIONS } from '@/common/picker-options';
import TargetingPerformanceHeader from '../shared/targeting-performance-header/targeting-performance-header.component';
import TargetingPerformanceOverview from '../shared/targeting-performance-overview/targeting-performance-overview.component';
import TargetingPerformanceHeatmap from '../shared/targeting-performance-heatmap/targeting-performance-heatmap.component';
import styles from './ad-item-categories.module.scss';

const AdItemCategories: React.FC = () => {
  const { adItem } = useAdItemDetailsView();

  const { perfDimensions, overview, heatmap, list, filters } = useAdItemCategoriesTargetingPerformance({
    adItem: adItem as AdItem,
  });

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
        <Typography verticalPadding="8px" variant="body-large-semibold">
          Category Listing
        </Typography>
        <div className={styles.filter_container}>
          <SearchInput
            placeholder="Search"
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
            key={filters.creatives?.selected?.join(',') || ''}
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

      <DataTable
        enableColumnHiding={false}
        fixedColumns={{ left: 1, right: 0 }}
        columns={list.columns}
        loading={list.loading}
        data={list.data as Array<AdItemTargetingPerformance>}
        pagination={list.pagination}
        onPaginationChange={list.handlePagination}
      />
    </div>
  );
};

export default AdItemCategories;
