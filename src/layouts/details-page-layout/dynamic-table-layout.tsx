import React from 'react';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography, carterColors } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from './styles/dynamic-table.module.scss';

interface DynamicTableInterface {
  searchEnabled?: boolean;
  searchPlaceholder: string;
  filtersOptions?: any[];
  filters: any;
  columns: any;
  data: any;
  totalCount: number;
  loading?: boolean;
  tableFallback: any;
  headerTitle?: string;
  rowStyle?: (item: any, index: number) => React.CSSProperties | undefined;
}

const DynamicTableLayout: React.FC<DynamicTableInterface> = props => {
  const {
    searchEnabled = true,
    searchPlaceholder,
    filtersOptions = [],
    filters,
    columns,
    data,
    totalCount,
    loading,
    tableFallback,
    headerTitle,
    rowStyle,
  } = props;

  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const { updateRegularQuery, updateFilterQuery, getFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  // Create filter configurations from filtersOptions
  const filterConfigs = filtersOptions.map(option => ({
    key: option.operationKey,
    mode: option.mode || 'single',
  }));

  // Create filter manager
  const filterManager = createFilterManager(getFilterQuery, filterConfigs, filters, undefined, router);

  const clearAllFilters = filterManager.createClearAllFilters(
    ['tab'],
    {
      pageNo: 1,
      pageSize: 10,
      sortBy: 'dspChannel',
      sortType: '+',
    },
    [],
  );
  return (
    <>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          {headerTitle && (
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              {headerTitle}
            </Typography>
          )}
          {searchEnabled && (
            <SearchInput
              placeholder={`Search for ${searchPlaceholder}`}
              initialValue={filters.search}
              onSearch={search => updateRegularQuery({ search })}
            />
          )}
          {filtersOptions.map((item, index) => (
            <PriorityFilters
              key={index}
              mode={item.mode}
              options={item.options}
              placeholder={item.placeholder}
              fallback={item.fallback}
              initialValue={item.initialValue}
              isOptionEqualToValue={(opt: any, value: any) => opt.value === value?.value}
              onChange={(selected: any) => updateFilterQuery(item.operationKey, selected)}
            />
          ))}
        </div>
        <div className={styles.actions_container}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          <ClearAllFilter isVisible={filterManager.hasAnySelections()} onClick={clearAllFilters} />
        </div>
      </div>
      <DataTable
        columns={columns}
        data={(data as any[]) ?? []}
        loading={loading}
        fixedColumns={{ left: 1, right: 1 }}
        fallback={tableFallback}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        rowStyle={rowStyle}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(totalCount),
          sort: [{ id: filters.sortBy ?? 'updatedAt', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0]?.id,
              sortType: sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
    </>
  );
};

export default DynamicTableLayout;
