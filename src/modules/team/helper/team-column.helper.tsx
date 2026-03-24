import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { UserAdvanced } from 'types';
import { UserGroupTeamSizeType } from 'types';
import { convertToTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip } from '@/components/tooltip';


export const TEAM_SIZE_OPTIONS = [
  { label: '0 - 5 members', value: UserGroupTeamSizeType.Range_0_5 },
  { label: '6 - 10 members', value: UserGroupTeamSizeType.Range_6_10 },
  { label: '11 - 15 members', value: UserGroupTeamSizeType.Range_11_15 },
  { label: '16 - 20 members', value: UserGroupTeamSizeType.Range_16_20 },
  { label: '20+ members', value: UserGroupTeamSizeType.RangePlus_20 },
];

export const getTeamFormColumn = () => {
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: ColumnDef<UserAdvanced, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => <LabelToolTip label={info.getValue()} />,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      cell: info => info.getValue(),
    }),
    columnHelper.accessor('userType', {
      header: 'User Type',
      cell: info => convertToTitleCase(info.getValue()),
    }),
    columnHelper.accessor('advertiserAccess.advertisersMapping', {
      header: 'Brands',
      cell: info => <TableMoreItem dataKey="advertiserName" options={info.getValue() ?? []} />,
    }),
    columnHelper.accessor('roleType', {
      header: 'Role',
      cell: info => convertToTitleCase(info.getValue()),
    }),
  );
  return columns;
};
