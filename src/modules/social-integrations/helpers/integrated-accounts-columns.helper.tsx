import { Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
// import { StatusType } from 'types';
import { StatusType } from 'types';
import MoreMenu from '@/components/menu/menu.component';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import { getBrandImage } from './imager.helper';

interface TGetIntegratedAccountsColumns {
  onResyncClick: (id: number) => void;
  onDeactivateClick: (id: number) => void;
}

export const getIntegratedAccountsColumns = (options: TGetIntegratedAccountsColumns) => {
  const { onResyncClick, onDeactivateClick } = options;
  const columnHelper = createColumnHelper<any>();
  const columns: ColumnDef<any, any>[] = [];
  const { getParsedDate } = useDateParser();
  columns.push(
    columnHelper.accessor('name', {
      header: 'Account Name',
      cell: ({ row }) => (
        <Typography>
          {getBrandImage(row.original.channelName.split(' ')[0].toLowerCase() === 'meta' ? 'facebook' : 'google', {
            height: 18,
            width: 18,
          })}
          &nbsp;
          {row.original.name}
        </Typography>
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('adAccountId', {
      header: 'Account ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
      enableSorting: false,
    }),

    columnHelper.accessor('email', {
      header: 'Email',
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('accountLinkStatus', {
      header: 'Status',
      cell: ({ getValue }) => <StatusChip label={getValue() === 'NOT_LINKED' ? 'Inactive' : getValue()} />,
      enableSorting: false,
    }),
    columnHelper.display({
      header: 'Last Sync',
      cell: info => (
        <span>
          {info.row.original.lastSync
            ? getParsedDate(info.row.original.lastSync, DATE_FORMAT.MMM_DD_YYYY_HH_MM)
            : '---'}
        </span>
      ),
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Options',
      cell: ({ row: { original: row } }) => {
        const isInactive = row.accountLinkStatus === toTitleCase(StatusType.Inactive);
        const options = isInactive
          ? [
              {
                label: 'Re-Sync',
                onClick: () => onResyncClick(row.id),
              },
            ]
          : [
              {
                label: 'Disconnect',
                onClick: () => onDeactivateClick(row.id),
              },
            ];
        return <MoreMenu options={options} />;
      },
    }),
  );

  return columns;
};
