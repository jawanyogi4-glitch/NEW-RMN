import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { Creative, CreativeSizeType, StatusType, WarningType } from 'types';
import {
  AD_ITEM_SIZE,
  AD_ITEM_TYPE,
  CreativeWarnings,
  DATE_FORMAT,
  DYNAMIC_APPROVAL_TOOLTIP,
} from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import MoreMenu from '@/components/menu/menu.component';
import { getCreativeOptions } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { DatabaseZapIcon } from '@/lib/icons';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';

type TGetLinkedCreativeColumns = {
  hasEditAccess?: boolean;
  onEditClick: (creative: Creative) => void;
  onDuplicateClick: (creative: Creative) => void;
  onStatusClick: (creative: Creative) => void;
  onSuspendClick: (creative: Creative) => void;
  onViewClick: (creative: Creative) => void;
  onViewDetailsClick: (creative: Creative) => void;
  isAdvertiser?: boolean;
};

export const getLinkedCreativesColumns = (options: TGetLinkedCreativeColumns) => {
  const {
    hasEditAccess,
    onEditClick,
    onDuplicateClick,
    onStatusClick,
    onSuspendClick,
    onViewClick,
    onViewDetailsClick,
    isAdvertiser,
  } = options;
  const columnHelper = createColumnHelper<Creative>();
  const columns: ColumnDef<Creative, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Creative',
      cell: ({ getValue, row: { original: row } }) => (
        <LabelToolTip
          buttonProps={{
            style: { color: carterColors['links-blue'] },
          }}
          label={getValue()}
          onClick={() => onViewDetailsClick(row)}
        />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Creative ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('adItemId', {
      header: 'Ad Item ID',
      enableSorting: false,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row: { original: row } }) => {
        const tooltip =
          Number(row.warnings?.length) > 0
            ? row.warnings?.map(item => (
                <>
                  {CreativeWarnings[item as WarningType]}.
                  <br />
                </>
              ))
            : undefined;
        return (
          <StatusChip
            label={row.status as StatusType}
            isLive={!!row.isLive}
            tooltip={tooltip}
            {...(!!row?.underReview && {
              icon: <DatabaseZapIcon size={20} style={{ marginTop: 8 }} color={carterColors['yellow-700']} />,
              tooltip: DYNAMIC_APPROVAL_TOOLTIP.CREATIVE,
            })}
          />
        );
      },
    }),
    columnHelper.accessor('sizeType', {
      header: 'Ad Item Type',
      cell: ({ getValue }) => <Typography>{(AD_ITEM_TYPE as any)[getValue()]}</Typography>,
    }),
    columnHelper.accessor('adSize', {
      header: 'Creative Size',
      enableSorting: false,
      cell: ({ row: { original: row } }) => (
        <Typography>
          {row.sizeType !== CreativeSizeType.Display ? (AD_ITEM_SIZE as any)[row.adSize as string] : `${row.adSize} px`}
        </Typography>
      ),
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      enableSorting: true,
      cell: ({ getValue }) => (
        <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} roundOff />
      ),
    }),
    columnHelper.display({
      header: 'Product Name',
      enableSorting: false,
      cell: ({ row }) => (
        <TableMoreItem options={(row.original.productMapping ?? []).filter(item => item?.name)} dataKey="name" />
      ),
    }),
    columnHelper.display({
      header: 'Products IDs',
      enableSorting: false,
      cell: ({ row }) => (
        <TableMoreItem
          options={(row.original.productMapping ?? []).filter(item => item?.partNumber)}
          dataKey="partNumber"
        />
      ),
    }),
    columnHelper.display({
      header: 'SKU IDs',
      enableSorting: false,
      cell: ({ row }) => (
        <TableMoreItem
          options={(row.original.productMapping ?? []).filter(item => item?.primarySkuId)}
          dataKey="primarySkuId"
        />
      ),
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),

    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />,
    }),
    columnHelper.accessor('adRevenue', {
      header: () => <RoundingTooltip>Ad Revenue</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />,
    }),
    columnHelper.accessor('roas', {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: () => <RoundingTooltip>CTR</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="percentage" />,
    }),
    columnHelper.accessor('cpc', {
      header: () => <RoundingTooltip>Avg CPC</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated At',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      header: 'Options',
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options = getCreativeOptions(row, {
          onDuplicateClick,
          onEditClick,
          onStatusClick,
          onSuspendClick,
          onViewClick,
          hasEditPermission: hasEditAccess,
          isAdvertiser,
        });
        return <MoreMenu options={options} />;
      },
    }),
  );
  return columns;
};
