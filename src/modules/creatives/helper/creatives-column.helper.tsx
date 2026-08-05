import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { Creative, CreativeSizeType, StatusType, Template, Variable, WarningType } from 'types';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import { isCampaignActionAllowed, toTitleCase } from '@/common/helpers';
import { AD_ITEM_SIZE, CreativeWarnings, DATE_FORMAT, DYNAMIC_APPROVAL_TOOLTIP } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import MoreMenu from '@/components/menu/menu.component';
import { isDuplicateAllowed } from '@/modules/campaign/helpers/campaign-navigation.helper';
import ROUTES from '@/common/routes';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { DatabaseZapIcon } from '@/lib/icons';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';

type TGetCreativeColumns = {
  hasFullAccess?: boolean;
  onDetailsClick: (creative: Creative) => void;
  onDuplicateClick: (creative: Creative) => void;
  onStatusClick: (creative: Creative) => void;
  onSuspendClick: (creative: Creative) => void;
  isAdvertiser?: boolean;
};

export const getCreativesColumns = (options: TGetCreativeColumns) => {
  const { hasFullAccess, onDetailsClick, onDuplicateClick, onSuspendClick, onStatusClick, isAdvertiser } = options;
  const columnHelper = createColumnHelper<Creative>();
  const columns: ColumnDef<Creative, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,

      cell: ({ getValue, row }) => (
        <LabelToolTip
          url={`${ROUTES.AD_ITEM.BASE}/${row.original.adItemId}?creativeId=${row.original.id}`}
          label={getValue()}
        />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Creative ID',
      enableSorting: true,

      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,

      cell: ({ getValue, row }) => {
        const tooltip =
          Number(row.original?.warnings?.length) > 0
            ? row.original.warnings?.map(item => (
                <>
                  {CreativeWarnings[item as WarningType]}.
                  <br />
                </>
              ))
            : undefined;
        return (
          <StatusChip
            label={getValue()}
            type={tooltip ? 'warning' : 'normal'}
            isLive={!!row.original.isLive}
            tooltip={tooltip}
            {...(!!row.original?.underReview && {
              icon: <DatabaseZapIcon size={20} style={{ marginTop: 8 }} color={carterColors['yellow-700']} />,
              tooltip: DYNAMIC_APPROVAL_TOOLTIP.CREATIVE,
            })}
          />
        );
      },
    }),
    columnHelper.accessor('adItemName', {
      header: 'Ad Item',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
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
      header: 'Total Impressions',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Total Clicks',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),

    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      enableSorting: true,

      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
    }),
    columnHelper.accessor('adRevenue', {
      header: () => <RoundingTooltip>Ad Revenue</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
    }),
    columnHelper.accessor('roas', {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('cpc', {
      header: () => <RoundingTooltip>Avg CPC</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
    }),
    columnHelper.accessor('adSize', {
      header: 'Creative Size',
      enableSorting: false,
      cell: ({ row }) => (
        <Typography>
          {row.original?.sizeType !== CreativeSizeType.Display
            ? AD_ITEM_SIZE[row.original.adSize as keyof typeof AD_ITEM_SIZE]
            : `${row.original?.adSize} px`}
        </Typography>
      ),
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',

      enableSorting: true,
      cell: ({ getValue }) => <DateTime hideTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',

      enableSorting: true,
      cell: ({ getValue }) => (
        <DateTime hideTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} roundOff />
      ),
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated Date',
      enableSorting: true,

      cell: ({ getValue }) => <DateTime hideTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      id: 'options',
      enableSorting: false,

      header: 'Options',
      cell: ({ row: { original: row } }) => {
        const options: any[] = [];
        options.push({
          label: 'More Details',
          onClick: () => onDetailsClick(row),
        });

        const isNotActionable =
          [StatusType.Pending].includes(row.status as StatusType) ||
          (row.status === StatusType.Active && row.underReview);

        if (!isNotActionable && hasFullAccess && isCampaignActionAllowed(row, isAdvertiser)) {
          if (isDuplicateAllowed(row.adItemStatus as StatusType, row.status as StatusType)) {
            options.push({
              label: 'Duplicate Creatives',
              onClick: () => onDuplicateClick(row),
            });
          }
          if ([StatusType.Active, StatusType.Paused].includes(row.status as StatusType)) {
            options.push({
              label: row.status === StatusType.Active ? 'Pause Creative' : 'Resume Creative',
              onClick: () => onStatusClick(row),
            });
          }
          if (row.status !== StatusType.Inactive) {
            options.push({
              label: 'Disable Creative',
              apply: (label: string) => <span style={{ color: carterColors['red-500'] }}>{label}</span>,
              onClick: () => onSuspendClick(row),
            });
          }
        }
        return <MoreMenu options={options} />;
      },
    }),
  );
  return columns;
};

type TGetTemplateColumns = {
  hasFullAccess?: boolean;
  onEditClick: (template: Template) => void;
  onStatusUpdate: (template: Template, updateType: StatusType) => void;
};

export const getTemplateColumns = (options: TGetTemplateColumns) => {
  const { hasFullAccess, onEditClick, onStatusUpdate } = options;

  const columnHelper = createColumnHelper<Template>();
  const columns: ColumnDef<Template, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('id', {
      header: 'Template ID',
      enableSorting: false,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ getValue }) => <StatusChip label={getValue()} />,
    }),
    columnHelper.accessor('size', {
      header: 'Ad Type',
      cell: ({ getValue }) => <Typography>{toTitleCase(getValue())}</Typography>,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last Updated',
      enableSorting: false,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  );

  if (hasFullAccess) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        cell: ({ row }) => {
          const options: any = [
            {
              label: 'Edit Template',
              apply: (label: string) => <Typography>{label}</Typography>,
              onClick: () => onEditClick(row.original),
            },
          ];
          const hasSuspendEvent = [StatusType.Pending, StatusType.Active].includes(row.original.status as StatusType);
          const hasActiveEvent = [StatusType.Pending, StatusType.Inactive].includes(row.original.status as StatusType);
          if (hasActiveEvent) {
            options.push({
              label: 'Enable Template',
              apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
              onClick: () => onStatusUpdate(row.original, StatusType.Active),
            });
          }
          if (hasSuspendEvent) {
            options.push({
              label: 'Disable Template',
              apply: (label: string) => <Typography color={carterColors['red-500']}>{label}</Typography>,
              onClick: () => onStatusUpdate(row.original, StatusType.Inactive),
            });
          }
          return <MoreMenu options={options} />;
        },
      }),
    );
  }
  return columns;
};

export const getVariableColumns = () => {
  const columnHelper = createColumnHelper<Variable>();
  const columns: ColumnDef<Variable, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('placeholder', {
      header: 'Placeholder',
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('type', {
      header: 'Type',
      cell: ({ getValue }) => <Typography>{toTitleCase(getValue())}</Typography>,
    }),
  );
  return columns;
};
