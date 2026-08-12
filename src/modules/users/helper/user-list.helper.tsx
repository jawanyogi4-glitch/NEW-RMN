import { UserAdvanced, UserType } from 'types';
import {
  Chip,
  ColumnDef,
  HyperLink,
  MoreMenu,
  OverflowList,
  Typography,
  carterColors,
  createColumnHelper,
  showSnackbar,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { ADVERTISER_ROLES, PUBLISHER_ROLES, READABLE_USER_ROLE } from '@/common/constants';
import { stringToColor } from '@/common/helpers';
import ROUTES from '@/common/routes';
import DateTimeParser from '@/lib/date-time-parser';
import { showCarterDialog } from '@/redux/actions';
import UsersService from '@/services/users/users.service';
import { SelectOption } from '@/types/common';
import styles from '../tabs/user-list/user-list.module.scss';

export const STATUS_FILTER_ID = 'status';
export const ROLES_FILTER_ID = 'roles';
export const STATUS_QUERY_KEY = 'statusId';
export const ROLES_QUERY_KEY = 'rolesId';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | [];
  queryStyle?: 'long' | 'short';
};

type TGetUserListColumns = {
  hasEditPermission?: boolean;
  currentUserId?: string;
  onResendClick?: (row: UserAdvanced) => void;
  onToggleStatusClick?: (row: UserAdvanced) => void;
  onEditClick?: (row: UserAdvanced) => void;
};

type GetUserFilterGroupsArgs = {
  userType: UserType;
};

type UserStatusContentProps = {
  message: string;
};

const getLastActiveInfo = (timestamp: string) => {
  if (!timestamp) {
    return '-';
  }

  const currentTimestamp = DateTimeParser.utc();
  const inputTimestamp = DateTimeParser.utc(timestamp);
  const diffMins = Math.abs(currentTimestamp.diff(inputTimestamp, 'minutes'));
  const diffHrs = Math.abs(currentTimestamp.diff(inputTimestamp, 'hours'));
  const diffDays = Math.abs(currentTimestamp.diff(inputTimestamp, 'days'));
  const diffMonths = Math.abs(currentTimestamp.diff(inputTimestamp, 'months'));
  const diffYears = Math.abs(currentTimestamp.diff(inputTimestamp, 'years'));

  if (diffMins < 1) {
    return 'Active now';
  }
  if (diffHrs < 1) {
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  }
  if (diffDays < 1) {
    return `${diffHrs} hour${diffHrs > 1 ? 's' : ''} ago`;
  }
  if (diffMonths < 1) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
  if (diffYears < 1) {
    return `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
  }
  return `${diffYears} year${diffYears > 1 ? 's' : ''} ago`;
};

export const UserStatusContent = ({ message }: UserStatusContentProps) => (
  <Typography variant="body-default" color={carterColors['text-secondary']}>
    {message}
  </Typography>
);

export const UserLastActiveCell = ({ user }: { user: UserAdvanced }) => {
  if (!user.active) {
    return <Chip label="Disabled" intent="inactive" size="small" />;
  }

  if (user.isFirstTimeLogin) {
    return <Chip label="Invited" intent="information" size="small" />;
  }

  const label = getLastActiveInfo(String(user.lastLoginTimestamp || ''));
  if (label === 'Active now') {
    return <Chip label="Active now" intent="positive" size="small" />;
  }

  return <Typography variant="body-medium">{label}</Typography>;
};

export const getUserFilterGroups = ({ userType }: GetUserFilterGroupsArgs): TableFilterGroup[] => {
  const roles = userType === UserType.Advertiser ? ADVERTISER_ROLES : PUBLISHER_ROLES;

  return [
    {
      id: 'user-filters',
      filters: [
        {
          id: ROLES_FILTER_ID,
          label: 'Roles',
          selectionMode: 'single' as const,
          list: {
            options: Object.entries(roles).map(([value, label]) => ({
              label,
              value,
            })),
            search: { enabled: false },
          },
        },
        {
          id: STATUS_FILTER_ID,
          label: 'Status',
          selectionMode: 'single' as const,
          list: {
            options: [
              { label: 'Active', value: 'true' },
              { label: 'Disabled', value: 'false' },
            ],
            search: { enabled: false },
          },
        },
      ],
    },
  ];
};

export const getUserFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const roles = getFilterQuery('roles');
  const rolesValue = !Array.isArray(roles) ? roles?.value : undefined;
  if (rolesValue) {
    value[ROLES_FILTER_ID] = [rolesValue];
  }

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[STATUS_FILTER_ID] = [statusValue];
  }

  return value;
};

export const getUserFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedRoles = value[ROLES_FILTER_ID]?.[0];
  const selectedStatus = value[STATUS_FILTER_ID]?.[0];

  return [
    {
      key: ROLES_QUERY_KEY,
      value: selectedRoles ? { label: '', value: selectedRoles } : [],
      queryStyle: 'short',
    },
    {
      key: STATUS_QUERY_KEY,
      value: selectedStatus ? { label: '', value: selectedStatus } : [],
      queryStyle: 'short',
    },
    // Clear legacy name params from the previous filter query format.
    {
      key: `${ROLES_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${STATUS_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

export const getUserListColumns = (config: TGetUserListColumns = {}) => {
  const { hasEditPermission, currentUserId, onEditClick, onResendClick, onToggleStatusClick } = config;
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: ColumnDef<UserAdvanced, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <div className={styles.name_cell}>
          <span
            className={styles.avatar}
            style={{ backgroundColor: stringToColor(String(info.row.original.firstName || '')) }}
            aria-hidden
          >
            {info.row.original.firstName?.[0] || 'U'}
          </span>
          <HyperLink href={`${ROUTES.USERS.EDIT}/${info.row.original.id}`} variant="body-medium" length={30}>
            {`${info.row.original?.firstName ?? ''} ${info.row.original?.lastName ?? ''}`.trim()}
          </HyperLink>
        </div>
      ),
      size: 180,
      enableSorting: true,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      cell: info => (
        <Typography variant="body-medium" length={30}>
          {info.getValue() ?? '--'}
        </Typography>
      ),
      size: 180,
      enableSorting: true,
    }),
    columnHelper.display({
      id: 'advertisers',
      header: 'Advertiser',
      cell: info => {
        const row = info.row.original;
        const brands = row.allowAllAdvertisers
          ? ['All']
          : (row.advertiserAccess?.advertisersMapping?.map(item => item.advertiserName).filter(Boolean) as string[]) ??
            [];
        if (!brands.length) {
          return <Typography variant="body-medium">--</Typography>;
        }
        return <OverflowList items={brands} getLabel={item => item} variant="body-medium" noWrap />;
      },
      size: 140,
      enableSorting: false,
    }),
    columnHelper.accessor('roleType', {
      header: 'Role',
      enableSorting: false,
      cell: info => (
        <Typography variant="body-medium">{READABLE_USER_ROLE[info.getValue() as string] ?? '--'}</Typography>
      ),
      size: 120,
    }),
    columnHelper.accessor('lastLoginTimestamp', {
      header: 'Login Activity',
      cell: info => <UserLastActiveCell user={info.row.original} />,
      size: 140,
      enableSorting: false,
    }),
  );

  if (hasEditPermission) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: ({ row }) => {
          const items: MoreMenuItem[] = [
            {
              id: 'edit-user',
              label: 'Edit User',
              onClick: () => onEditClick?.(row.original),
            },
          ];

          if (currentUserId !== row.original.id) {
            if (row.original.isFirstTimeLogin) {
              items.push({
                id: 'resend-invitation',
                label: 'Resend Invitation',
                onClick: () => onResendClick?.(row.original),
              });
            } else {
              items.push({
                id: 'toggle-status',
                label: row.original.active ? 'Disable User' : 'Enable User',
                variant: row.original.active ? 'danger' : 'brand',
                onClick: () => onToggleStatusClick?.(row.original),
              });
            }
          }

          return <MoreMenu items={items} />;
        },
      }),
    );
  }

  return columns;
};

type ShowUpdateUserStatusDialogArgs = {
  user: UserAdvanced;
  usersService: UsersService;
  onSuccess: () => void;
};

export const showUpdateUserStatusDialog = ({ user, usersService, onSuccess }: ShowUpdateUserStatusDialogArgs) => {
  const isActive = user.active;
  showCarterDialog({
    title: isActive ? 'Disable User ?' : 'Enable User ?',
    variant: isActive ? 'error' : 'information',
    Content: UserStatusContent,
    contentProps: {
      message: isActive
        ? 'This action will disable the user and they will not be able to access your network.'
        : 'This action will enable the user',
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-disable' : 'confirm-enable',
        children: isActive ? 'Yes, Disable' : 'Yes, Enable',
        variant: 'primary',
        color: isActive ? 'negative' : undefined,
        onClick: () =>
          usersService
            .toggleUserActiveById({ id: user.id, activate: !isActive })
            .then(() => {
              onSuccess();
              showSnackbar({
                message: 'User status successfully updated',
                type: 'success',
                testId: 'enable-disabled-user',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

type ShowResendInvitationDialogArgs = {
  user: UserAdvanced;
  usersService: UsersService;
  onSuccess: () => void;
};

export const showResendInvitationDialog = ({ user, usersService, onSuccess }: ShowResendInvitationDialogArgs) => {
  showCarterDialog({
    title: 'Resend Invitation?',
    variant: 'information',
    Content: UserStatusContent,
    contentProps: {
      message: 'This action will resend the invitation email to the user.',
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: 'confirm-resend',
        children: 'Yes, Proceed',
        variant: 'primary',
        onClick: () =>
          usersService
            .resendInvitation(user.id)
            .then(() => {
              onSuccess();
              showSnackbar({
                message: 'Invitation email sent, please check your inbox for further instructions',
                type: 'success',
                testId: 'resend-dialog',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

type ShowBulkUpdateUserStatusDialogArgs = {
  selected: UserAdvanced[];
  isActive: boolean;
  usersService: UsersService;
  onSuccess: () => void;
};

export const showBulkUpdateUserStatusDialog = ({
  selected,
  isActive,
  usersService,
  onSuccess,
}: ShowBulkUpdateUserStatusDialogArgs) => {
  showCarterDialog({
    title: isActive ? 'Disable User(s) ?' : 'Enable User(s) ?',
    variant: isActive ? 'error' : 'information',
    Content: UserStatusContent,
    contentProps: {
      message: isActive
        ? `This action will disable ${selected.length} user(s) and they will not be able to access your network.`
        : `This action will enable ${selected.length} user(s)`,
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-disable' : 'confirm-enable',
        children: isActive ? 'Yes, Disable' : 'Yes, Enable',
        variant: 'primary',
        color: isActive ? 'negative' : undefined,
        onClick: () =>
          usersService
            .toggleMultipleUserActiveById(selected.map(item => ({ id: item.id, activate: !isActive })))
            .then(() => {
              onSuccess();
              showSnackbar({
                message: 'User status successfully updated',
                type: 'success',
                testId: 'enable-disabled-user-multiple',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

type HandleUserBulkActionArgs = {
  isActive: boolean;
  selected: UserAdvanced[];
  usersService: UsersService;
  onSuccess: () => void;
};

export const handleUserBulkAction = ({ isActive, selected, usersService, onSuccess }: HandleUserBulkActionArgs) => {
  if (!selected.length) {
    showSnackbar({ message: 'Select at least one user', type: 'warning' });
    return;
  }

  const isValidSelection = isActive ? selected.every(item => item.active) : selected.every(item => !item.active);

  if (!isValidSelection) {
    showSnackbar({ message: 'No actions available for the current selection', type: 'warning' });
    return;
  }

  showBulkUpdateUserStatusDialog({ selected, isActive, usersService, onSuccess });
};

type GetUserBulkActionItemsArgs = {
  selected: UserAdvanced[];
  usersService: UsersService;
  onSuccess: () => void;
};

export const getUserBulkActionItems = ({
  selected,
  usersService,
  onSuccess,
}: GetUserBulkActionItemsArgs): MoreMenuItem[] => {
  if (!selected.length) return [];

  if (selected.every(item => item.active)) {
    return [
      {
        id: 'disable-users',
        label: 'Disable User(s)',
        variant: 'danger',
        onClick: () =>
          handleUserBulkAction({
            isActive: true,
            selected,
            usersService,
            onSuccess,
          }),
      },
    ];
  }

  if (selected.every(item => !item.active)) {
    return [
      {
        id: 'enable-users',
        label: 'Enable User(s)',
        variant: 'brand',
        onClick: () =>
          handleUserBulkAction({
            isActive: false,
            selected,
            usersService,
            onSuccess,
          }),
      },
    ];
  }

  return [];
};
