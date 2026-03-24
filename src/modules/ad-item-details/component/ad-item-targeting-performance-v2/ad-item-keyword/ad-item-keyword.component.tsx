import React from 'react';
import { AdItem, AdItemTargetingPerformance } from 'types';
import { DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import useAdItemKeywordTargetingPerformance from '@/modules/ad-item-details/helper/targeting-performance/ad-item-keyword-targeting-performance.helper';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { TARGETING_PERFORMANCE_TYPE_OPTIONS } from '@/common/picker-options';
import TargetingPerformanceHeader from '../shared/targeting-performance-header/targeting-performance-header.component';
import TargetingPerformanceOverview from '../shared/targeting-performance-overview/targeting-performance-overview.component';
import TargetingPerformanceHeatmap from '../shared/targeting-performance-heatmap/targeting-performance-heatmap.component';
import styles from './ad-item-keyword.module.scss';

const AdItemKeyword: React.FC = () => {
  const { adItem } = useAdItemDetailsView();

  const { filters, perfDimensions, overview, heatmap, list } = useAdItemKeywordTargetingPerformance({
    adItem: adItem as AdItem,
  });

  return (
    <div className={styles.container}>
      <TargetingPerformanceHeader title="Keywords" isKeywords onToggleFilter={perfDimensions.handleChange} />

      <div className={styles.content_container}>
        <div className={styles.overview_section}>
          <TargetingPerformanceOverview data={overview.data} type="keywords" />
        </div>

        <div className={styles.heatmap_section}>
          <TargetingPerformanceHeatmap data={heatmap.data} type="keywords" />
        </div>
      </div>

      <div className={styles.divider} />

      <div className={styles.body_container}>
        <Typography verticalPadding="8px" variant="body-large-semibold">
          Keywords Listing
        </Typography>
        <div className={styles.filter_container}>
          <SearchInput
            placeholder="Search"
            key="keyword-search-input"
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
            initialValue={filters.creatives.selected ?? []}
            loading={filters.creatives.loading}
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

export default AdItemKeyword;
