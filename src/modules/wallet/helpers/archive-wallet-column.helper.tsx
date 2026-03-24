import { Wallet, WalletType } from 'types';
import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { toTitleCase, truncateString } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import ROUTES from '@/common/routes';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import { DATE_FORMAT } from '@/common/constants';
import useDateParser from '@/common/hooks/data-parser.hook';
import DateTime from '@/components/data-grid/date-time/date-time.component';

type IArchiveWallet = {
  isPublisher?: boolean;
};

export const archivedWalletColumn = (config: IArchiveWallet = {}) => {
  const { isPublisher } = config;
  const columnHelper = createColumnHelper<Wallet>();
  const { getParsedDate } = useDateParser();
  const columns: ColumnDef<Wallet, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: row => (
        <Hyperlink
          url={`${ROUTES.WALLET.BASE}/${row.row.original.id}`}
          title={row.row.original.name}
          label={truncateString(row.row.original.name)}
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Wallet ID',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: true,
    }),
  );

  if (isPublisher) {
    columns.push(
      columnHelper.accessor('type', {
        header: 'Wallet type',
        cell: info => toTitleCase(info.row.original?.type),
        size: 180,
        enableSorting: true,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('advertiserName', {
      header: 'Advertisers',
      enableSorting: false,
      cell: info => {
        const walletType = info.row.original.type;
        if (walletType !== WalletType.Open) {
          return <p>{info.row.original.advertiserName ?? ''}</p>;
        }
        return <p> All </p>;
      },
      size: 100,
    }),
    columnHelper.accessor('userGroupIdList', {
      header: 'Teams',
      enableSorting: false,
      cell: info => {
        return info.row?.original.allowAllUserGroups ? (
          <p>All</p>
        ) : (
          <TableMoreItem options={info.row.original?.userGroupMapping ?? []} dataKey="name" />
        );
      },
      size: 140,
    }),
    columnHelper.accessor('totalAmount', {
      header: 'Total Added',
      cell: info => (
        <NumericHelper
          value={info.row.original.totalAmount}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      size: 140,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ row }) =>
        row.original.startDate ? (
          <DateTime date={row.original.startDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ row }) =>
        row.original.endDate ? (
          <DateTime date={row.original.endDate} roundOff dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
        ) : (
          '--'
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('archivedAt', {
      header: 'Archived on',
      cell: info => <p>{getParsedDate(info.row.original.archivedAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)}</p>,
      size: 140,
      enableSorting: true,
    }),
  );

  return columns;
};
