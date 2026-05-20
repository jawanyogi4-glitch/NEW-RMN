import React, { useState, useMemo } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { Drawer } from '@mui/material';
import { ParentCompany } from 'types';
import { ColumnToggle, DataTable, SearchInput } from 'shyftlabs-dsl';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../styles/advertisers.module.scss';
import { getParentCompanyListColumns } from '../helpers/parent-company-column.helper';
import AdvertisersDrawer from './advertisers-drawer.component';

const ParentCompanyComponent = () => {
  const router = useRouter();
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const { permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerProperty, setDrawerProperty] = useState<ParentCompany>();

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
  };

  const handleAdvertiserDrawerOpen = (dataRow: ParentCompany) => {
    setDrawerProperty(dataRow);
    setIsDrawerOpen(true);
  };

  const { getQueriesForAPI, getRegularQuery, updateRegularQuery, getFilterQuery } = useQueryHelper();

  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const { data } = useSWR({ key: 'parentCompanyList', filters }, payload => {
    const { pageNo, pageSize, name } = payload.filters;
    return parentCompanyService.getParentCompanies(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        filters: {
          name,
        },
        sort: getSortBy(columns, filters.sortType as string, filters.sortBy as string, 'createdAt'),
      },
      { silent: true },
    );
  });

  const filterManager = createFilterManager(
    getFilterQuery,
    [], // No additional filters, just search
    { search: filters.name }, // Map name to search for consistency
    undefined, // No date range
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(
    ['tab'], // Preserve tab parameter
    {}, // No default parameters
    [], // No local state to clear
  );

  const columns = getParentCompanyListColumns({
    hasAdvertiserEditAccess: permission?.ADVERTISER_MANAGEMENT.fullAccess,
    handleAdvertiserDrawerOpen,
  });

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0].id,
        sortType: sort?.[0].desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };
  return (
    <div className={styles.tab_container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-parent"
            data-testid="search-parent"
            placeholder="Search for Parent"
            initialValue={getRegularQuery('name')}
            debounceTime={1000}
            onSearch={(search: any) => updateRegularQuery({ name: search })}
          />
        </div>

        <div className={styles.end_controls}>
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
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.parentCompanies.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        data={(data?.data?.parentCompanies.content as ParentCompany[]) || []}
        onPaginationChange={handlePaginationChange}
      />

      <Drawer anchor="right" onClose={handleDrawerClose} open={isDrawerOpen}>
        {drawerProperty && <AdvertisersDrawer handleClose={handleDrawerClose} parentCompany={drawerProperty} />}
      </Drawer>
    </div>
  );
};

export default ParentCompanyComponent;
