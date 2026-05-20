import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { SectionType, UserAdvanced, UserAdvancedFilters, UserType } from 'types';
import { SearchInput, DataTable, Button, PriorityFilters, ColumnToggle } from 'shyftlabs-dsl';
import { AlertCircleIcon } from '@/lib/icons';
import UsersService from '@/services/users/users.service';
import { ADVERTISER_ROLES, PUBLISHER_ROLES } from '@/common/constants';
import logger from '@/common/logger';
import useDialog from '@/contexts/dialog/dialog.hook';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { colors } from '@/lib/material-ui/theme';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../styles/user-listing.module.scss';
import { getUserListColumns } from '../helper/user-column.helper';
import { statusFiler, usersVars } from '../helper/users.common';

interface IUserListing {
  userType?: string;
}

const UserListing: React.FC<IUserListing> = props => {
  const { userType } = props;
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { enableColumnHiding } = useConfigs();

  const router = useRouter();
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const usersService = useMemo(() => new UsersService(), []);
  const { user, permission, isPublisher } = useUser();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    {
      key: 'pageSize',
      defaultValue: 10,
    },
    {
      key: 'search',
    },
    {
      key: 'statusId',
      defaultValue: 'all',
    },
    {
      key: 'rolesId',
      defaultValue: 'all',
    },
    {
      key: 'sortBy',
      defaultValue: 'name',
    },
    {
      key: 'sortType',
      defaultValue: '+',
    },
  ] as const);

  const {
    data,
    isLoading,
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
        userType: variables?.userType?.toUpperCase(),
        currentUser: false,
        search,
        section: SectionType.User,
      };

      if (statusId !== 'all') {
        payload.active = filters.statusId === 'true';
      }

      if (rolesId === 'all') {
        delete payload.roleType;
      } else {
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

  const onToggleStatusClick = (row: UserAdvanced) => {
    const isActive = row.active;
    const {
      statusToggle: { testId, titleDisable, titleEnable, messageDisable, messageEnable },
      confirmDisable,
      confirmEnable,
      error,
      info,
    } = usersVars;
    showDialog({
      testId: testId,
      title: isActive ? titleDisable : titleEnable,
      titleProps: {
        icon: <AlertCircleIcon color={isActive ? colors.red400 : colors.blue700} />,
      },
      message: isActive ? messageDisable : messageEnable,
      confirmBtnProps: {
        text: isActive ? confirmDisable : confirmEnable,
        color: isActive ? error : info,
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        usersService
          .toggleUserActiveById({ id: row.id, activate: !isActive })
          .then(() => {
            mutateUsers();
          })
          .catch(err => {
            logger.error(err);
          });
      },
      rejectHandler: () => {
        logger.info('Reject');
      },
    });
  };

  const onEditClick = (user: UserAdvanced) => {
    const { id } = user;
    router.push(`${ROUTES.USERS.EDIT}/${id}`);
  };

  const onResendClick = (user: UserAdvanced) => {
    const { testId, title, message, alert } = usersVars.resendDialog;
    showDialog({
      testId: testId,
      title: title,
      message: message,
      confirmBtnProps: {
        text: 'Yes, Proceed',
        color: 'primary',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        usersService
          .resendInvitation(user.id)
          .then(() => {
            mutateUsers();
            showAlert(alert, AlertVariant.SUCCESS);
          })
          .catch(err => {
            logger.error(err);
          });
      },
      rejectHandler: () => {
        logger.info('Reject');
      },
    });
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'roles', mode: 'single' },
      { key: 'status', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const columns = getUserListColumns({
    onEditClick,
    onResendClick,
    onToggleStatusClick,
    currentUserId: user?.id,
    hasEditPermission: permission?.USER_MANAGEMENT.fullAccess && isPublisher,
  });

  const handleMultipleSuspendClick = ({
    selected,
    isActive,
    resetRowSelection,
  }: {
    selected: UserAdvanced[];
    isActive: boolean;
    resetRowSelection: (defaultState?: boolean) => void;
  }) => {
    const {
      multipleSuspend: { testId, titleDisable, titleEnable },
      confirmDisable,
      confirmEnable,
      error,
      info,
    } = usersVars;
    showDialog({
      testId: testId,
      title: isActive ? titleDisable : titleEnable,
      titleProps: {
        icon: <AlertCircleIcon color={isActive ? colors.red400 : colors.blue700} />,
      },
      message: isActive
        ? `This action will disable ${selected.length ?? 0} user(s) and they will not be able to access your network.`
        : `This action will enable ${selected.length ?? 0} users(s)`,
      confirmBtnProps: {
        text: isActive ? confirmDisable : confirmEnable,
        color: isActive ? error : info,
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        usersService
          .toggleMultipleUserActiveById(selected.map(user => ({ id: user.id, activate: !isActive })))
          .then(() => {
            mutateUsers();
            resetRowSelection();
          })
          .catch(err => {
            logger.error(err);
          });
      },
      rejectHandler: () => {},
    });
  };

  const isRowSelectionEnabled = (row: UserAdvanced): boolean => {
    if (row.id === user?.id) {
      return false;
    }
    if (isPublisher && permission?.USER_MANAGEMENT.fullAccess) {
      return !row?.isFirstTimeLogin;
    }
    return false;
  };

  return (
    <div className={styles.container}>
      {userType && (
        <div className={styles.section_head}>
          <SearchInput
            key="search-user-list"
            initialValue={getRegularQuery('search')}
            onSearch={search => updateRegularQuery({ search })}
            placeholder="Search for User"
            data-testid="user-search-input"
          />
          <PriorityFilters
            key={`roles-${router.asPath}`}
            placeholder="Roles"
            initialValue={getFilterQuery('roles')}
            onChange={selected => updateFilterQuery('roles', selected)}
            mode="single"
            options={[
              {
                label: 'All Roles',
                value: 'all',
              },
              ...Object.entries(userType === UserType.Advertiser ? ADVERTISER_ROLES : PUBLISHER_ROLES).map(item => ({
                label: item[1],
                value: item[0],
              })),
            ]}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            placeholder="Status"
            mode="single"
            initialValue={getFilterQuery('status')}
            onChange={selected => updateFilterQuery('status', selected)}
            options={statusFiler}
          />
          <div className={styles.end_controls}>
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
      )}
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        enableColumnHiding={enableColumnHiding}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        data={(data?.data?.usersAdvanced?.content as UserAdvanced[]) ?? []}
        enableRowSelection={({ original }) => isRowSelectionEnabled(original)}
        // fallback={{ title: 'No User Yet', description: 'Click “+ New User” to create' }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data.usersAdvanced?.totalCount),
          sort: [{ id: filters.sortBy ?? 'name', desc: filters.sortType === '-' }],
        }}
        renderActionButton={(selected, rowInstance) => {
          if (selected.length) {
            const isActiveOnly = selected.every(item => item.active);
            const isInActiveOnly = selected.every(item => !item.active);
            const { resetRowSelection } = rowInstance;
            if (isActiveOnly) {
              return (
                <Button
                  label="Disable User(s)"
                  variant="danger"
                  color=""
                  onClick={() => handleMultipleSuspendClick({ selected, isActive: true, resetRowSelection })}
                />
              );
            }
            if (isInActiveOnly) {
              return (
                <Button
                  label="Enable User(s)"
                  variant="tertiary"
                  onClick={() => handleMultipleSuspendClick({ selected, isActive: false, resetRowSelection })}
                />
              );
            }
            return <p>no actions available</p>;
          }
          return null;
        }}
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
    </div>
  );
};

export default UserListing;
