import React, { ChangeEventHandler, useCallback, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  Drawer,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { UserGroup } from 'types';
import { useRouter } from 'next/router';
import WalletService from '@/services/wallet/wallet.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import TeamDetailsDrawer from '@/modules/wallets/wallet/components/team-details-drawer/team-details-drawer.component';
import { getTeamsColumns } from '@/modules/wallets/wallet/helper/teams.helper';
import { TEAM_SIZE_OPTIONS } from '@/common/picker-options';
import styles from './wallet-linked-teams.module.scss';

const TEAM_SIZE_FILTER_ID = 'teamSize';

const WalletLinkedTeams = () => {
  const walletService = useMemo(() => new WalletService(), []);
  const router = useRouter();
  const walletId = router.query.id as string;
  const tableRef = useRef<TableRef<UserGroup>>(null);
  const [isDrawerVisible, setIsDrawerVisible] = useState(false);
  const selectedUserGroup = useRef<UserGroup | null>(null);
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search', defaultValue: '' },
    { key: 'teamSizeId', defaultValue: 'all' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const displayAllMembers = (group: UserGroup) => {
    selectedUserGroup.current = group;
    setIsDrawerVisible(true);
  };

  const columns = getTeamsColumns({
    hasActionAccess: false,
    handleSeeAllMembersClick: displayAllMembers,
    handleEditClick: () => undefined,
  });

  const { data, isValidating } = useSWR(
    walletId
      ? {
          key: 'getAllLinkedUserToWallet',
          filters,
          walletId,
        }
      : null,
    payload => {
      const { pageNo, pageSize, search, sortType, sortBy, teamSizeId } = payload.filters;

      return walletService.getAllLinkedTeams(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
          filters: {
            search,
            ...(teamSizeId !== 'all' && { teamSizeRange: teamSizeId }),
            walletId: payload.walletId,
          },
        },
        { silent: true },
      );
    },
  );

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
    event => {
      const search = event.target.value.trim();
      if (search === (getRegularQuery('search') || '')) return;
      updateRegularQuery({ search });
    },
    [getRegularQuery, updateRegularQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    const selectedValue = value[TEAM_SIZE_FILTER_ID]?.[0];
    const selectedOption = TEAM_SIZE_OPTIONS.find(option => option.value === selectedValue);
    updateFilterQuery(
      TEAM_SIZE_FILTER_ID,
      selectedOption ? { label: selectedOption.label, value: selectedOption.value } : [],
    );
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

  const filterGroups = useMemo(
    () => [
      {
        id: 'team-filters',
        filters: [
          {
            id: TEAM_SIZE_FILTER_ID,
            label: 'Team Size',
            selectionMode: 'single' as const,
            list: {
              options: TEAM_SIZE_OPTIONS.map(option => ({
                label: option.label,
                value: option.value,
              })),
              search: { enabled: false },
            },
          },
        ],
      },
    ],
    [],
  );

  const filterValue = useMemo(() => {
    const value: TableFilterValue = {};
    const teamSize = getFilterQuery('teamSize');
    const teamSizeValue = !Array.isArray(teamSize) ? teamSize?.value : undefined;
    if (teamSizeValue) {
      value[TEAM_SIZE_FILTER_ID] = [teamSizeValue];
    }
    return value;
  }, [getFilterQuery]);

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-linked-team"
          placeholder="Search for Users/Teams"
          defaultValue={getRegularQuery('search')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Team filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Teams Found: ${totalCount}`}</Typography>}
        fixedColumns={{ left: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.content as UserGroup[]) || []}
        onPaginationChange={handlePaginationChange}
      />
      <Drawer
        open={isDrawerVisible}
        data-testid="team-member-drawer"
        header={{
          title: 'Team Composition',
          description: `All members with access to ${selectedUserGroup.current?.name}`,
          onClose: () => setIsDrawerVisible(false),
        }}
      >
        <TeamDetailsDrawer groupId={selectedUserGroup.current?.id as string} />
      </Drawer>
    </div>
  );
};

export default WalletLinkedTeams;
