import React from 'react';
import { DataTable, SearchInput, ColumnDef } from 'shyftlabs-dsl';
import { SelectionFieldConfig } from '../selection-field.types';
import styles from './selection-table.module.scss';

export interface SelectionTableProps<TData = any> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  loading?: boolean;
  config: SelectionFieldConfig;
  pagination: {
    pageNo: number;
    pageSize: number;
    totalCount: number;
  };
  onSearch: (searchTerm: string) => void;
  onPaginationChange: (page: number, pageSize: number) => void;
}

const SelectionTable = <TData,>({
  data,
  columns,
  loading = false,
  config,
  pagination,
  onSearch,
  onPaginationChange,
}: SelectionTableProps<TData>) => {
  return (
    <div className={styles.container}>
      <SearchInput
        placeholder={config.searchPlaceholder}
        className={styles.search_input}
        onSearch={onSearch}
        data-testid={config.testId ? `${config.testId}-search-input` : undefined}
      />
      <DataTable
        data={data}
        columns={columns}
        loading={loading}
        skeletonLength={config.pageSize || 5}
        fixedColumns={{ left: 0, right: 0 }}
        enableColumnHiding={false}
        pagination={
          config.showPagination !== false
            ? {
                pageNo: pagination.pageNo,
                pageSize: pagination.pageSize,
                totalCount: pagination.totalCount,
              }
            : undefined
        }
        onPaginationChange={config.showPagination !== false ? onPaginationChange : undefined}
        pageSizeOptions={config.pageSizeOptions || [5]}
        paginationButton={{
          showFirstPageButton: true,
          showLastPageButton: true,
        }}
      />
    </div>
  );
};

export default SelectionTable;
