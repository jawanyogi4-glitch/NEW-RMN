import React, { useRef, useState } from 'react';
import { Button, MoreMenu, SearchField, Table, TableColumnVisibility, TableFilter, type TableRef } from 'carter-dsl';
import { AudienceTargetKeyValues } from 'types';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { MoreVerticalIcon } from '@/lib/icons';
import styles from './key-values-list.module.scss';
import { getKeyValueBulkActionItems, useKeyValuesListHelper } from './helpers/key-values-list.helper';

const KeyValuesComponent = () => {
  const tableRef = useRef<TableRef<AudienceTargetKeyValues>>(null);
  const { enableColumnHiding } = useConfigs();
  const [selectedKeyValues, setSelectedKeyValues] = useState<AudienceTargetKeyValues[]>([]);

  const { filters, hasAudienceEditAccess, filterGroups, filterValue, actions, table } = useKeyValuesListHelper();

  const handleSelectionChange = (selected: AudienceTargetKeyValues[]) => {
    setSelectedKeyValues(prev => {
      if (
        prev.length === selected.length &&
        prev.every((item, index) => item.id === selected[index]?.id && item.status === selected[index]?.status)
      ) {
        return prev;
      }
      return selected;
    });
  };

  const bulkActionItems = getKeyValueBulkActionItems({
    selected: selectedKeyValues,
    onSuccess: () => {
      tableRef.current?.table.resetRowSelection();
      setSelectedKeyValues([]);
      actions.refetch();
    },
  });

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <SearchField
          debounceMs={1000}
          placeholder="Search for Key/values"
          className={styles.search_field}
          defaultValue={filters.search}
          onChange={({ target }) => actions.handleSearch(target.value)}
          data-testid="search-key-value"
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={actions.handleFilterChange}
            triggerAriaLabel="Key/Value filters"
          />
          {hasAudienceEditAccess && (
            <MoreMenu
              triggerAriaLabel="Key/Value table actions"
              trigger={
                <Button
                  variant="secondary"
                  size="medium"
                  endIcon={<MoreVerticalIcon />}
                  disabled={bulkActionItems.length === 0}
                >
                  Actions
                </Button>
              }
              items={bulkActionItems}
            />
          )}
        </div>
      </div>
      <Table
        ref={tableRef}
        tableTitle={({ totalCount }) => `Found : ${totalCount}`}
        columns={table.columns}
        fixedColumns={{ left: 1, right: hasAudienceEditAccess ? 1 : 0 }}
        data={table.list}
        loading={table.loading}
        pagination={table.pagination}
        onPaginationChange={table.handlePaginationChange}
        enableRowSelection={hasAudienceEditAccess}
        onSelectionChange={handleSelectionChange}
      />
    </div>
  );
};

export default KeyValuesComponent;
