import React, { ChangeEventHandler, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  Drawer,
  SearchField,
  Table,
  TableColumnVisibility,
  Typography,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { ParentCompany } from 'types';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getParentCompanyListColumns } from '../../helper/parent-company-list.helper';
import AdvertisersDrawer from '../../components/advertisers-drawer/advertisers-drawer.component';
import styles from './parent-company-list.module.scss';

const ParentCompanyList = () => {
  const tableRef = useRef<TableRef<ParentCompany>>(null);
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const { permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const selectedParentCompany = useRef<ParentCompany | null>(null);

  const { getQueriesForAPI, getRegularQuery, updateRegularQuery } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const handleAdvertiserDrawerOpen = (dataRow: ParentCompany) => {
    selectedParentCompany.current = dataRow;
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    selectedParentCompany.current = null;
    setIsDrawerOpen(false);
  };

  const columns = getParentCompanyListColumns({
    hasAdvertiserEditAccess: permission?.ADVERTISER_MANAGEMENT.fullAccess,
    handleAdvertiserDrawerOpen,
  });

  const { data, isValidating } = useSWR({ key: 'parentCompanyList', filters }, payload => {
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

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const name = event.target.value.trim();
    if (name === (getRegularQuery('name') || '')) return;
    updateRegularQuery({ name });
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'createdAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-parent"
          placeholder="Search for Parent"
          defaultValue={getRegularQuery('name')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
        </div>
      </div>

      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => (
          <Typography>{`Parent Companies Found: ${totalCount || '--'}`}</Typography>
        )}
        fixedColumns={{ left: 1, right: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.parentCompanies.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.data?.parentCompanies.content as ParentCompany[]) || []}
        onPaginationChange={handlePaginationChange}
      />

      <Drawer
        open={isDrawerOpen}
        drawerWidth="lg"
        onOpenChange={open => {
          if (!open) handleDrawerClose();
        }}
        header={{
          title: <Typography tooltipSide="bottom" variant='heading-medium' length={70}>{selectedParentCompany.current?.name || ''}</Typography>,
          description: "Advertisers linked to this parent company.",
          onClose: handleDrawerClose
        }}
      >
        {selectedParentCompany.current && (
          <AdvertisersDrawer handleClose={handleDrawerClose} parentCompany={selectedParentCompany.current} />
        )}
      </Drawer>
    </div>
  );
};

export default ParentCompanyList;
