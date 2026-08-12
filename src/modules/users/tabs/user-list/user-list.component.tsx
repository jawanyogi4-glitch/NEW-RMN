import React, { ChangeEventHandler, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import {
  Button,
  MoreMenu,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { SectionType, UserAdvanced, UserAdvancedFilters, UserType } from 'types';
import { getSortBy } from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import ROUTES from '@/common/routes';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useUser from '@/contexts/user-data/user-data.hook';
import { MoreVerticalIcon } from '@/lib/icons';
import UsersService from '@/services/users/users.service';
import {
  getUserBulkActionItems,
  getUserFilterGroups,
  getUserFilterUpdates,
  getUserFilterValue,
  getUserListColumns,
  showResendInvitationDialog,
  showUpdateUserStatusDialog,
} from '../../helper/user-list.helper';
import styles from './user-list.module.scss';

interface IUserList {
  userType: UserType;
}

const UserList: React.FC<IUserList> = ({ userType }) => {
  const router = useRouter();
  const tableRef = useRef<TableRef<UserAdvanced>>(null);
  const { enableColumnHiding } = useConfigs();
  const usersService = useMemo(() => new UsersService(), []);
  const { user, permission, isPublisher } = useUser();
  const [selectedUsers, setSelectedUsers] = useState<UserAdvanced[]>([]);

  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateMultipleFilterQueries } =
    useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'rolesId' },
    { key: 'sortBy', defaultValue: 'name' },
    { key: 'sortType', defaultValue: '+' },
  ] as const);

  const hasEditPermission = Boolean(permission?.USER_MANAGEMENT.fullAccess && isPublisher);

  const handleSelectionChange = (selected: UserAdvanced[]) => {
    setSelectedUsers(prev => {
      if (
        prev.length === selected.length &&
        prev.every((item, index) => item.id === selected[index]?.id && item.active === selected[index]?.active)
      ) {
        return prev;
      }
      return selected;
    });
  };

  const columns = getUserListColumns({
    hasEditPermission,
    currentUserId: user?.id,
    onEditClick: selectedUser => router.push(`${ROUTES.USERS.EDIT}/${selectedUser.id}`),
    onResendClick: selectedUser =>
      showResendInvitationDialog({
        user: selectedUser,
        usersService,
        onSuccess: mutateUsers,
      }),
    onToggleStatusClick: selectedUser =>
      showUpdateUserStatusDialog({
        user: selectedUser,
        usersService,
        onSuccess: mutateUsers,
      }),
  });

  const {
    data,
    isValidating,
    mutate: mutateUsers,
  } = useSWR(
    {
      key: `getAllUserList${userType}`,
      filters,
      userType,
    },
    variables => {
      const { pageNo, pageSize, rolesId, statusId, search, sortBy, sortType } = variables.filters;
      const payload: UserAdvancedFilters = {
        userType: variables.userType?.toUpperCase(),
        currentUser: false,
        search,
        section: SectionType.User,
      };

      if (statusId && statusId !== 'all') {
        payload.active = statusId === 'true';
      }

      if (rolesId && rolesId !== 'all') {
        payload.roleType = rolesId;
      }

      return usersService.getAllUsers(
        {
          filters: payload,
          pageSize: Number(pageSize),
          page: Number(pageNo),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'name'),
        },
        { silent: true },
      );
    },
  );

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const search = event.target.value.trim();
    if (search === (getRegularQuery('search') || '')) return;
    updateRegularQuery({ search });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getUserFilterUpdates({ value }));
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'name',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const filterGroups = useMemo(() => getUserFilterGroups({ userType }), [userType]);
  const filterValue = useMemo(() => getUserFilterValue({ getFilterQuery }), [getFilterQuery]);
  const bulkActionItems = getUserBulkActionItems({
    selected: selectedUsers,
    usersService,
    onSuccess: () => {
      tableRef.current?.table.resetRowSelection();
      setSelectedUsers([]);
      mutateUsers();
    },
  });

  const isRowSelectionEnabled = (row: UserAdvanced): boolean => {
    if (row.id === user?.id) return false;
    if (isPublisher && permission?.USER_MANAGEMENT.fullAccess) {
      return !row?.isFirstTimeLogin;
    }
    return false;
  };

  const searchPlaceholder = userType === UserType.Publisher ? 'Search publishers' : 'Search advertisers';

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="user-search-input"
          placeholder={searchPlaceholder}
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
            triggerAriaLabel="User filters"
          />
          {hasEditPermission && (
            <MoreMenu
              triggerAriaLabel="User table actions"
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
        columns={columns}
        enableRowSelection={isPublisher ? row => isRowSelectionEnabled(row.original) : undefined}
        onSelectionChange={handleSelectionChange}
        tableTitle={({ totalCount }) => <Typography>{`Items Found: ${totalCount || '--'}`}</Typography>}
        fixedColumns={{ left: 1, right: hasEditPermission ? 1 : 0 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data.usersAdvanced?.totalCount),
          sort: [{ id: filters.sortBy ?? 'name', desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.data?.usersAdvanced?.content as UserAdvanced[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default UserList;
