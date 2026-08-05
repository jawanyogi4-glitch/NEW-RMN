import { UserGroup } from 'types';
import { createColumnHelper, ColumnDef, Typography, Button, Badge, OverflowList, MoreMenu } from 'carter-dsl';
import { toTitleCase } from '@/common/helpers';
import { READABLE_USER_ROLE } from '@/common/constants';
import { PencilIcon } from '@/lib/icons';

type ITeamsColumns = {
  handleSeeAllMembersClick: (group: UserGroup) => void;
  handleEditClick: (group: UserGroup) => void;
  hasActionAccess?: boolean;
};

export const getTeamsColumns = (config: ITeamsColumns) => {
  const { handleSeeAllMembersClick, handleEditClick, hasActionAccess } = config;
  const columnHelper = createColumnHelper<UserGroup>();
  const columns: ColumnDef<UserGroup, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info.getValue()}
        </Typography>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Group ID',
      cell: info => <Badge size="medium">{info.getValue()}</Badge>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created by',
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info.getValue()}
        </Typography>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('size', {
      header: 'Total Members',
      cell: row => <Typography variant="body-medium">{row.row.original.userIdList?.length || '0'}</Typography>,
      enableSorting: true,
    }),
    columnHelper.display({
      header: 'Composition',
      cell: ({ row }) =>
        row.original.userIdList.length > 0 ? (
          <Button onClick={() => handleSeeAllMembersClick(row.original)} variant="tertiary" size="medium">
            See all members
          </Button>
        ) : (
          <Typography variant="body-medium">--</Typography>
        ),
      enableSorting: false,
    }),
  );
  if (hasActionAccess) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        enableSorting: false,
        cell: info => (
          <MoreMenu
            items={[
              {
                id: 'edit-team',
                label: 'Edit Team',
                icon: <PencilIcon />,
                onClick: () => handleEditClick(info.row.original),
              },
            ]}
          />
        ),
        size: 140,
      }),
    );
  }

  return columns;
};

type UsersMapping = {
  advertisersMapping: {
    advertiserName: string;
    id: number;
  };
  email: string;
  id: number;
  name: string;
  role: string;
  userType: string;
};

export const getTeamDetailsColumns = () => {
  const columnHelper = createColumnHelper<UsersMapping>();
  const columns: ColumnDef<UsersMapping, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => <Typography length={20}>{info.getValue()}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('userType', {
      header: 'User Type',
      cell: info => <Typography>{toTitleCase(info.getValue())}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('advertisersMapping', {
      header: 'Brand',
      cell: info => {
        const mapping = info.getValue() ?? [{ advertiserName: '--' }];
        return (
          <OverflowList
            items={Array.isArray(mapping) ? mapping : [mapping]}
            getLabel={item => item.advertiserName ?? ''}
            variant="body-medium"
            noWrap
          />
        );
      },
      enableSorting: false,
    }),
    columnHelper.accessor('role', {
      header: 'Role',
      cell: info => <Typography>{READABLE_USER_ROLE[info.getValue() as string]}</Typography>,
      enableSorting: false,
    }),
  );
  return columns;
};
