import React from 'react';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography, carterColors } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { RefreshCcw } from 'lucide-react';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from './styles/dynamic-table.module.scss';

interface DynamicTableInterface {
  hideAction?: boolean;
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
  defaultSort?: { sortBy: string; sortType: string };
  fixedColumns?: { left?: number; right?: number };
  channelMsg?: string;
}

const DynamicTableLayout: React.FC<DynamicTableInterface> = props => {
  const {
    hideAction = false,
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
    defaultSort = { sortBy: 'id', sortType: '+' },
    fixedColumns: fixedColumnsProp,
    channelMsg,
  } = props;

  const router = useRouter();
  const { enableColumnHiding: enableColumnHidingFromConfig } = useConfigs();
  const isColumnHidingEnabled = hideAction ? false : enableColumnHidingFromConfig !== false;
  const { updateRegularQuery, updateFilterQuery, getFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filterConfigs = filtersOptions.map(option => ({
    key: option.operationKey,
    mode: option.mode || 'single',
  }));

  const filterManager = createFilterManager(getFilterQuery, filterConfigs, filters, undefined, router);

  const clearAllFilters = filterManager.createClearAllFilters(
    ['tab'],
    {
      pageNo: 1,
      pageSize: 10,
      sortBy: defaultSort.sortBy,
      sortType: defaultSort.sortType,
    },
    [],
  );

  const showToolbar = Boolean(headerTitle) || searchEnabled || filtersOptions.length > 0 || isColumnHidingEnabled;

  return (
    <>
      {showToolbar && (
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
            {channelMsg && (
              <div className={styles.actions_text_container}>
                <Typography variant="body-medium" color={carterColors['text-400']}>
                  {channelMsg}
                </Typography>
                <RefreshCcw size={15} className={styles.refresh_icon} />
              </div>
            )}
            <ColumnToggle
              columns={columns}
              enableColumnHiding={isColumnHidingEnabled}
              columnVisibility={columnVisibility}
              onColumnVisibilityChange={handleColumnVisibilityChange}
            />
            {filterManager.hasAnySelections() && (
              <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
            )}
          </div>
        </div>
      )}
      <DataTable
        columns={columns}
        data={(data as any[]) ?? []}
        loading={loading}
        fixedColumns={fixedColumnsProp ?? { left: 1, right: 1 }}
        fallback={tableFallback}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={isColumnHidingEnabled}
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
