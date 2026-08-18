import React, { useCallback, useRef, useState } from 'react';
import { Button, MoreMenu, SearchField, Table, TableColumnVisibility, TableFilter, type TableRef } from 'carter-dsl';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { MoreVerticalIcon } from '@/lib/icons';
import { Segment } from '@/models';
import OnsiteCohortDetailsDrawer from './components/onsite-cohort-details-drawer.component';
import {
  getOnsiteCohortBulkActionItems,
  isOnsiteCohortEditDisabled,
  useOnsiteCohortListHelper,
} from './helpers/onsite-cohort-list.helper';
import styles from './onsite-cohort-list.module.scss';

const OnsiteCohortList = () => {
  const tableRef = useRef<TableRef<Segment>>(null);
  const { enableColumnHiding } = useConfigs();
  const [selectedSegments, setSelectedSegments] = useState<Segment[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);

  const handleViewDetails = useCallback((segment: Segment) => {
    setSelectedSegment(segment);
  }, []);

  const { filters, hasAudienceEditAccess, userId, filterGroups, filterValue, actions, table } =
    useOnsiteCohortListHelper({ onViewDetails: handleViewDetails });

  const handleSelectionChange = (selected: Segment[]) => {
    setSelectedSegments(prev => {
      if (
        prev.length === selected.length &&
        prev.every((item, index) => item.id === selected[index]?.id && item.isActive === selected[index]?.isActive)
      ) {
        return prev;
      }
      return selected;
    });
  };

  const bulkActionItems = getOnsiteCohortBulkActionItems({
    selected: selectedSegments,
    userId,
    onSuccess: () => {
      tableRef.current?.table.resetRowSelection();
      setSelectedSegments([]);
      actions.refetch();
    },
  });

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <SearchField
          debounceMs={1000}
          placeholder="Search for audiences"
          className={styles.search_field}
          defaultValue={filters.search}
          onChange={({ target }) => actions.handleSearch(target.value)}
          data-testid="search-onsite-cohort"
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={actions.handleFilterChange}
            triggerAriaLabel="On-site cohort filters"
          />
          {hasAudienceEditAccess && (
            <MoreMenu
              triggerAriaLabel="On-site cohort table actions"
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
        fixedColumns={{ left: 1, right: 1 }}
        data={table.list}
        loading={table.loading}
        pagination={table.pagination}
        onPaginationChange={table.handlePaginationChange}
        enableRowSelection={hasAudienceEditAccess}
        onSelectionChange={handleSelectionChange}
      />
      <OnsiteCohortDetailsDrawer
        segmentId={selectedSegment?.id ?? null}
        editDisabled={isOnsiteCohortEditDisabled(selectedSegment)}
        onClose={() => setSelectedSegment(null)}
      />
    </div>
  );
};

export default OnsiteCohortList;
