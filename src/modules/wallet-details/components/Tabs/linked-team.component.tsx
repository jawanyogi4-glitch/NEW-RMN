import React, { useState } from 'react';
import useSWR from 'swr';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { UserGroup } from 'types';
import { Drawer } from '@/lib/material-ui';
import WalletService from '@/services/wallet/wallet.service';
import TeamComposition from '@/modules/wallet/components/team-composition';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { linkedTeamColumns } from '@/modules/wallet/helpers/linked-team-column.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from './wallet-tabs.module.scss';

const LinkedTeamWallet = () => {
  const walletService = new WalletService();
  const router = useRouter();
  const walletId = router.query.id as string;
  const [isDrawerVisible, setDrawerVisible] = useState<boolean>(false);
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();

  const updateUserGroupHandler = (id: string) => {
    setDrawerVisible(true);
    updateRegularQuery({ userGroup: id });
  };

  const columns = linkedTeamColumns({
    updateUserGroupHandler,
  });

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'teamSizeId', defaultValue: 'all' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const { data, isValidating } = useSWR(
    {
      key: 'getAllLinkedUserToWallet',
      filters,
      walletId,
    },
    payload => {
      const { pageNo, pageSize, search, sortType, sortBy, teamSizeId } = payload.filters;

      return walletService.getAllLinkedTeams(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
          filters: {
            search,
            size: teamSizeId !== 'all' ? Number(teamSizeId) : undefined,
            walletId: payload.walletId,
          },
        },
        { silent: true },
      );
    },
  );

  const filterManager = createFilterManager(
    getFilterQuery,
    [{ key: 'teamSize', mode: 'single' }],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const teamSizeOptions = [
    {
      label: 'All Team Sizes',
      value: 'all',
    },
    ...Array.from({ length: 20 }, (_, index) => index + 1).map((item: number) => ({
      label: item.toString(),
      value: item.toString(),
    })),
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-linked-team"
            data-testid="search-linked-team"
            placeholder="Search for Users/Teams"
            initialValue={getRegularQuery('search')}
            debounceTime={1000}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            key={`size-${router.asPath}`}
            placeholder="Team Size"
            initialValue={getFilterQuery('teamSize')}
            options={teamSizeOptions}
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
        data={(data?.content as Array<UserGroup>) || []}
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
      <Drawer
        data-testid="team-member-drawer"
        open={isDrawerVisible}
        onClose={() => setDrawerVisible(false)}
        anchor="right"
      >
        <TeamComposition onCloseClick={() => setDrawerVisible(false)} />
      </Drawer>
    </div>
  );
};

export default LinkedTeamWallet;
