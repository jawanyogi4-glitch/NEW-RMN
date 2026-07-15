import React, { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { UserGroup } from 'types';
import { Drawer } from '@/lib/material-ui';
import WalletService from '@/services/wallet/wallet.service';
import TeamComposition from '@/modules/wallet/components/team-composition';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { teamsColumns } from '@/modules/wallet/helpers/team-column.helper';
import useDataTableVisibilityHelper, { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { TEAM_SIZE_OPTIONS } from '@/modules/team/helper/team-column.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from '../styles/team.module.scss';

const Team = () => {
  const router = useRouter();
  const walletService = new WalletService();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const [selectedUserGroupId, setSelectedUserGroupId] = useState<string | null>(null);
  const { permission } = useUser();
  const { enableColumnHiding } = useConfigs();

  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();

  const updateUserGroupHandler = (id: string) => {
    setSelectedUserGroupId(id);
    setIsDrawerVisible(true);
  };
  const filters = getQueriesForAPI([
    {
      key: 'pageNo',
      defaultValue: 1,
    },
    {
      key: 'pageSize',
      defaultValue: 10,
    },
    {
      key: 'search',
      defaultValue: '',
    },
    {
      key: 'teamSizeId',
      defaultValue: 'all',
    },
    {
      key: 'sortType',
      defaultValue: '-',
    },
    {
      key: 'sortBy',
      defaultValue: 'updatedAt',
    },
  ] as const);

  const filterManager = createFilterManager(
    getFilterQuery,
    [{ key: 'teamSize', mode: 'single' }],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const columns = teamsColumns({
    hasActionAccess: !(permission?.WALLET.noAccess || permission?.WALLET.viewAccess),
    updateUserGroupHandler,
  });

  const { data, isValidating } = useSWR(
    {
      key: 'getAllTeams',
      filters,
    },
    payload => {
      const { pageNo, pageSize, search: name, teamSizeId: teamSize, sortType, sortBy } = payload.filters;
      return walletService.getAllLinkedTeams(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy, 'updatedAt'),
          filters: {
            ...(name && { name }),
            ...(teamSize !== 'all' && { teamSizeRange: teamSize }),
          },
        },
        { silent: true },
      );
    },
  );

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-team"
            data-testid="search-team"
            placeholder="Search for Teams"
            initialValue={getRegularQuery('search')}
            debounceTime={1000}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            key={`size-${router.asPath}`}
            placeholder="Team Size"
            initialValue={getFilterQuery('teamSize')}
            options={[...TEAM_SIZE_OPTIONS]}
            mode="single"
            onChange={selected => updateFilterQuery('teamSize', selected)}
          />
        </div>
        <div className={styles.actions}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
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
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.content as UserGroup[]) || []}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0]?.id ?? 'updatedAt',
              sortType: sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
      <Drawer
        data-testid="team-member-drawer"
        open={isDrawerVisible}
        onClose={() => setIsDrawerVisible(false)}
        sx={{
          '& .MuiDrawer-paper': {
            marginTop: '15px',
            marginBottom: '15px',
            marginRight: '15px',
            height: 'calc(100% - 30px)',
            borderRadius: '12px',
            overflow: 'hidden',
          },
        }}
        anchor="right"
      >
        <div
          style={{
            height: '100%',
            overflowY: 'auto',
          }}
        >
          <TeamComposition userGroupId={selectedUserGroupId} onCloseClick={() => setIsDrawerVisible(false)} />
        </div>
      </Drawer>
    </div>
  );
};

export default Team;
