import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { AdItem } from 'types';
import { AD_PRIORITY } from '@/common/picker-options';
import StatusChip from '@/components/status-chip/status-chip.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import ROUTES from '@/common/routes';
import { DATE_FORMAT } from '@/common/constants';
import { RoundingTooltip } from '@/components/tooltip';

export const walletAdItemColumns = () => {
  const columnHelper = createColumnHelper<AdItem>();
  const columns: ColumnDef<AdItem, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => <Hyperlink label={info.getValue()} url={`${ROUTES.AD_ITEM.BASE}/${info.row.original.id}`} />,
      size: 160,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => <StatusChip label={info.getValue()} isLive={!!info.row.original.isLive} />,
      size: 120,
    }),
    columnHelper.accessor('priority', {
      header: 'Priority',
      cell: info => <p>{AD_PRIORITY[Math.max(0, info.getValue() - 1)]}</p>,
      size: 120,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 140,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 140,
    }),
    columnHelper.accessor('totalBudget', {
      header: () => <RoundingTooltip>Budget</RoundingTooltip>,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} showTooltip fallback="--" />,
      size: 120,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} showTooltip fallback="--" />,
      size: 120,
    }),
    columnHelper.accessor('currentBidAmount', {
      header: () => <RoundingTooltip>Remaining</RoundingTooltip>,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} showTooltip fallback="--" />,
      size: 120,
      enableSorting: false,
    }),
  );

  return columns;
};
