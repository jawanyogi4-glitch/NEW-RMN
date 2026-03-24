import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { UserGroup } from 'types';
import Button from '@/components/button/button.component';

interface ILinkedTeamColumns {
  updateUserGroupHandler?: (id: string) => void;
}

export const linkedTeamColumns = (config: ILinkedTeamColumns) => {
  const { updateUserGroupHandler } = config;
  const columnHelper = createColumnHelper<UserGroup>();
  const columns: ColumnDef<UserGroup, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => info.getValue(),
      size: 160,
    }),
    columnHelper.accessor('id', {
      header: 'Group ID',
      cell: info => info.getValue(),
      size: 140,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created By',
      cell: info => info.getValue(),
      size: 160,
    }),
    columnHelper.accessor('size', {
      header: '# of Member',
      cell: info => info.getValue(),
      size: 120,
    }),
    columnHelper.accessor(row => row, {
      id: 'composition',
      header: 'Composition',
      cell: info =>
        info.getValue().userIdList.length > 0 ? (
          <Button
            style={{ color: '#007AFF' }}
            onClick={() => updateUserGroupHandler?.(info.getValue().id)}
            title="See all members"
          />
        ) : (
          <p>--</p>
        ),
      size: 140,
      enableSorting: false,
    }),
  );

  return columns;
};
