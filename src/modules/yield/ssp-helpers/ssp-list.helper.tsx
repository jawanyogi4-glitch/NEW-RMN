import { carterColors, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { SspStatusType, SupplySidePlatform } from 'types';
import { toTitleCase } from '@/common/helpers';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import MoreMenu, { MenuItemProps } from '@/components/menu/menu.component';

export const getSSPListColumns = ({
  onStatusClick,
  onEditClick,
  actionable,
}: {
  onStatusClick: (row: SupplySidePlatform, status: SspStatusType) => void;
  onEditClick: (row: SupplySidePlatform) => void;
  actionable?: boolean;
}) => {
  const columnHelper = createColumnHelper<SupplySidePlatform>();
  const columns: ColumnDef<SupplySidePlatform, any>[] = [];
  columns.push(
    columnHelper.accessor('sspName', {
      header: 'SSP Name',
      enableSorting: false,
      cell: ({ getValue, row }) => (
        <LabelToolTip label={getValue()} trimLength={30} url={`${ROUTES.YIELD.SSP}/${row.original.id}`} />
      ),
    }),
    columnHelper.accessor('linkedYieldGroups', {
      header: 'Yield Groups',
      enableSorting: false,
      cell: ({ getValue }) => <TableMoreItem options={getValue() ?? []} dataKey="name" />,
    }),
    columnHelper.accessor('adTagsCount', {
      header: 'Ad Tag',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('adTypes', {
      header: 'Ad Types',
      enableSorting: false,
      cell: ({ getValue }) => (
        <TableMoreItem options={(getValue() ?? []).map((item: string) => ({ label: toTitleCase(item) }))} />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: ({ getValue }) => <StatusChip label={getValue()} />,
    }),
    columnHelper.accessor('totalRequest', {
      header: 'Bid Requests Sent',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="none" value={getValue()} />,
    }),
    columnHelper.accessor('totalResponse', {
      header: 'Bid Responses Received',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="none" value={getValue()} />,
    }),
    columnHelper.accessor('fillRate', {
      header: 'Fill Rate',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="percentage" value={getValue()} />,
    }),
    columnHelper.accessor('bidsWon', {
      header: 'Bids Won',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="none" value={getValue()} />,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Total Impressions',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="none" value={getValue()} />,
    }),
    columnHelper.accessor('renderRate', {
      header: 'Render Rate',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="percentage" value={getValue()} />,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Total Clicks',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="none" value={getValue()} />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip mode="percentage" value={getValue()} />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Total Ad Spend',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip value={getValue()} />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip value={getValue()} />,
    }),
    columnHelper.accessor('eCPC', {
      header: 'eCPC',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip value={getValue()} />,
    }),
  );
  if (actionable) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        cell: ({ row }) => {
          const isActive = row.original.status === SspStatusType.Active;
          const options: Array<MenuItemProps> = [
            {
              label: 'Edit SSP',
              onClick: () => onEditClick(row.original),
            },
            {
              label: isActive ? 'Disable SSP' : 'Enable SSP',
              apply: (label: string) => (
                <Typography color={isActive ? carterColors['red-700'] : carterColors['green-700']}>{label}</Typography>
              ),
              onClick: () => onStatusClick(row.original, isActive ? SspStatusType.Inactive : SspStatusType.Active),
            },
          ];
          return <MoreMenu options={options} />;
        },
      }),
    );
  }
  return columns;
};
