import { UserAdvanced } from 'types';
import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { getLastActiveInfo, stringToColor } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import MoreMenu from '@/components/menu/menu.component';
import { LabelToolTip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import { Avatar, Stack } from '@/lib/material-ui';
import { colors } from '@/lib/material-ui/theme';
import { READABLE_USER_ROLE } from '@/common/constants';

type TGetUserListColumn = {
  hasEditPermission?: boolean;
  currentUserId?: string;
  onResendClick?: (row: UserAdvanced) => void;
  onToggleStatusClick?: (row: UserAdvanced) => void;
  onEditClick?: (row: UserAdvanced) => void;
};

export const getUserListColumns = (config: TGetUserListColumn = {}) => {
  const { hasEditPermission, currentUserId, onEditClick, onResendClick, onToggleStatusClick } = config;
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: ColumnDef<UserAdvanced, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar
            sx={{
              bgcolor: stringToColor(String(info.row.original.firstName || '')),
            }}
          >
            {info.row.original.firstName?.[0] || 'R'}
          </Avatar>
          <LabelToolTip
            url={`${ROUTES.USERS.EDIT}/${info.row.original.id}`}
            label={`${info.row.original?.firstName} ${info.row.original?.lastName}`}
          />
        </Stack>
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.display({
      header: 'Advertisers',
      cell: info => {
        const row = info.row.original;
        const brands = row.allowAllAdvertisers ? [{ advertiserName: 'All' }] : row.advertiserAccess?.advertisersMapping;
        return <TableMoreItem options={brands ?? []} dataKey="advertiserName" />;
      },
      size: 100,
      enableSorting: false,
    }),
    columnHelper.accessor('roleType', {
      header: 'Role',
      enableSorting: false,
      cell: info => {
        return READABLE_USER_ROLE[info.getValue() as string];
      },
      size: 140,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last Active',
      cell: info => {
        const row = info.row.original;
        if (row.active) {
          return <p>{row.isFirstTimeLogin ? 'Invited' : getLastActiveInfo(String(row.lastLoginTimestamp || ''))}</p>;
        }
        return <p style={{ color: colors.red400 }}> Disabled </p>;
      },
      size: 140,
      enableSorting: true,
    }),
  );

  if (hasEditPermission) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        cell: ({ row }) => {
          const options = [];
          options.push({
            label: 'Edit User',
            onClick: () => onEditClick?.(row.original),
          });
          if (currentUserId !== row.original.id) {
            if (row.original.isFirstTimeLogin) {
              options.push({
                label: 'Resend Invitation',
                onClick: () => onResendClick?.(row.original),
              });
            } else {
              options.push({
                label: row.original.active ? 'Disable User' : 'Enable User',
                apply: (label: string) => {
                  return <span style={{ color: row.original.active ? colors.red400 : colors.blue700 }}>{label}</span>;
                },
                onClick: () => onToggleStatusClick?.(row.original),
              });
            }
          }
          return <MoreMenu options={options} />;
        },
      }),
    );
  }
  return columns;
};

export const getAdvertiserSelect = () => {
  const columnHelper = createColumnHelper<{ id: string; label: string; value: any }>();
  const columns: ColumnDef<{ id: string; label: string; value: any }, any>[] = [];
  columns.push(
    columnHelper.accessor('label', {
      header: '',
      cell: info => <LabelToolTip label={info.getValue()} />,
    }),
  );
  return columns;
};
