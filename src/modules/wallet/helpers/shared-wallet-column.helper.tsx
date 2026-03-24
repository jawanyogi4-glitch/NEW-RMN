import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { SharedWallet, StatusType } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import { numericHelper } from '@/common/helpers';
import StatusChip from '@/components/status-chip/status-chip.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import MoreMenu from '@/components/menu/menu.component';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import { colors } from '@/lib/material-ui/theme';
import useDateParser from '@/common/hooks/data-parser.hook';

interface ISharedWalletColumns {
  isEditAllowed?: boolean;
  onWalletNameClick: (wallet: SharedWallet) => void;
  onWalletEdit: (wallet: SharedWallet, mode: 'enable' | 'edit') => void;
  onWalletStatusChange: (wallet: SharedWallet) => void;
  selectedThemeColor: string;
}

export const sharedWalletColumns = (config: ISharedWalletColumns) => {
  const { isEditAllowed, onWalletNameClick, onWalletEdit, onWalletStatusChange, selectedThemeColor } = config;

  const { getParsedDate } = useDateParser();
  const columnHelper = createColumnHelper<SharedWallet>();
  const columns: ColumnDef<SharedWallet, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Shared Wallet Name',
      cell: info => (
        <LabelToolTip label={info.getValue()} trimLength={20} onClick={() => onWalletNameClick(info.row.original)} />
      ),
      size: 200,
      enableSorting: false,
    }),
    columnHelper.accessor('adItemsMapping', {
      header: 'Linked Ad Items',
      cell: info => <TableMoreItem options={info.getValue() ?? []} dataKey="name" />,
      size: 150,
      enableSorting: false,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => <StatusChip label={info.getValue()} />,
      size: 100,
      enableSorting: false,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      cell: info => info.getValue(),
      size: 150,
      enableSorting: false,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created On',
      cell: info => (info.getValue() ? getParsedDate(info.getValue(), DATE_FORMAT.MM_D_YYYY_H_MM_A) : '--'),
      size: 150,
      enableSorting: false,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last Updated At',
      cell: info => (info.getValue() ? getParsedDate(info.getValue(), DATE_FORMAT.MM_D_YYYY_H_MM_A) : '--'),
      size: 150,
      enableSorting: false,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Total Ad Spend</RoundingTooltip>,
      cell: info =>
        numericHelper(info.getValue(), {
          append: '$',
          shorten: true,
          defaultValue: '$0',
          trimTo: 2,
        }),
      size: 120,
      enableSorting: false,
    }),
  );

  if (isEditAllowed) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: info => (
          <MoreMenu
            options={[
              {
                label: 'Edit Wallet',
                onClick: () => onWalletEdit(info.row.original, 'edit'),
              },
              {
                label:
                  info.row.original.status === StatusType.Active ? 'Disable Shared Wallet' : 'Enable Shared Wallet',
                apply: label => (
                  <span
                    style={{
                      color: info.row.original.status === StatusType.Active ? colors.red400 : selectedThemeColor,
                    }}
                  >
                    {label}
                  </span>
                ),
                onClick: () => onWalletStatusChange(info.row.original),
              },
            ]}
          />
        ),
        size: 100,
        enableSorting: false,
      }),
    );
  }

  return columns;
};
