import { useRouter } from 'next/router';
import { UserGroup } from 'types';
import { ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import MoreMenu from '@/components/menu/menu.component';
import ROUTES from '@/common/routes';
import Button from '@/components/button/button.component';
import { READABLE_USER_ROLE } from '@/common/constants';
import { convertToTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip } from '@/components/tooltip';

type ITeamsColumns = {
  updateUserGroupHandler?: (id: string) => void;
  hasActionAccess?: boolean;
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

export const teamsColumns = (config: ITeamsColumns) => {
  const router = useRouter();
  const { updateUserGroupHandler, hasActionAccess } = config;
  const columnHelper = createColumnHelper<UserGroup & { composition?: string; actions?: boolean }>();
  const columns: ColumnDef<UserGroup, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 120,
      cell: info => <Typography trimLength={30}>{info.getValue()}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('id', {
      header: 'Group ID',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created by',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('size', {
      header: 'Total Members',
      cell: row => row.row.original.userIdList?.length || '--',
      size: 140,
      enableSorting: false,
    }),
    columnHelper.accessor('composition', {
      header: 'Composition',
      cell: ({ row }) =>
        row.original.userIdList.length > 0 ? (
          <Button
            style={{ color: '#007AFF' }}
            onClick={() => updateUserGroupHandler?.(row.original.id)}
            title="See all members"
          />
        ) : (
          <p>--</p>
        ),
      size: 140,
      enableSorting: false,
    }),
  );
  if (hasActionAccess) {
    columns.push(
      columnHelper.accessor('actions', {
        header: 'Options',
        enableSorting: false,
        cell: info => (
          <MoreMenu
            options={[
              {
                label: 'Edit Team',
                onClick: () => {
                  router.push({
                    pathname: ROUTES.WALLET.ADD_TEAM,
                    query: { id: info.row.original.id },
                  });
                },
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

export const teamCompositionColumns = () => {
  const columnHelper = createColumnHelper<UsersMapping>();
  const columns: ColumnDef<UsersMapping, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 20,
      cell: info => <LabelToolTip label={info.getValue()} />,
      enableSorting: false,
    }),
    columnHelper.accessor('userType', {
      header: 'User Type',
      cell: info => convertToTitleCase(info.getValue()),
      size: 140,
      enableSorting: false,
    }),
    columnHelper.accessor('advertisersMapping', {
      header: 'Brand',
      cell: info => {
        const mapping = info.getValue() ?? [{ advertiserName: '--' }];
        return <TableMoreItem dataKey="advertiserName" options={mapping} />;
      },
      size: 140,
      enableSorting: false,
    }),
    columnHelper.accessor('role', {
      header: 'Role',
      cell: info => {
        return READABLE_USER_ROLE[info.getValue() as string];
      },
      size: 140,
      enableSorting: false,
    }),
  );
  return columns;
};
