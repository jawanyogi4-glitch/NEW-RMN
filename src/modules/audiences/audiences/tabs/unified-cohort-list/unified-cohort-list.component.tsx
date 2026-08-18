import React, { useCallback, useRef, useState } from 'react';
import { Button, MoreMenu, SearchField, Table, TableColumnVisibility, TableFilter, type TableRef } from 'carter-dsl';
import { OffsiteCohort } from 'types';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { MoreVerticalIcon } from '@/lib/icons';
import UnifiedCohortDetailsDrawer from './components/unified-cohort-details-drawer.component';
import {
  getUnifiedCohortBulkActionItems,
  isUnifiedCohortEditDisabled,
  useUnifiedCohortListHelper,
} from './helpers/unified-cohort-list.helper';
import styles from './unified-cohort-list.module.scss';

const UnifiedCohortList = () => {
  const tableRef = useRef<TableRef<OffsiteCohort>>(null);
  const { enableColumnHiding } = useConfigs();
  const [selectedCohorts, setSelectedCohorts] = useState<OffsiteCohort[]>([]);
  const [selectedCohort, setSelectedCohort] = useState<OffsiteCohort | null>(null);

  const handleViewDetails = useCallback((cohort: OffsiteCohort) => {
    setSelectedCohort(cohort);
  }, []);

  const { filters, hasAudienceEditAccess, audienceService, filterGroups, filterValue, actions, table } =
    useUnifiedCohortListHelper({ onViewDetails: handleViewDetails });

  const handleSelectionChange = (selected: OffsiteCohort[]) => {
    setSelectedCohorts(prev => {
      if (
        prev.length === selected.length &&
        prev.every((item, index) => item.id === selected[index]?.id && item.isActive === selected[index]?.isActive)
      ) {
        return prev;
      }
      return selected;
    });
  };

  const bulkActionItems = getUnifiedCohortBulkActionItems({
    selected: selectedCohorts,
    audienceService,
    onSuccess: () => {
      tableRef.current?.table.resetRowSelection();
      setSelectedCohorts([]);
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
          data-testid="search-unified-cohort"
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={actions.handleFilterChange}
            triggerAriaLabel="Unified cohort filters"
          />
          {hasAudienceEditAccess && (
            <MoreMenu
              triggerAriaLabel="Unified cohort table actions"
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
      <UnifiedCohortDetailsDrawer
        cohortId={selectedCohort?.id ?? null}
        editDisabled={isUnifiedCohortEditDisabled(selectedCohort)}
        onClose={() => setSelectedCohort(null)}
      />
    </div>
  );
};

export default UnifiedCohortList;
