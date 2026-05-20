import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Tooltip, Typography } from 'shyftlabs-dsl';
import { AdSlot, Placement, SlotType, StatusType } from 'types';
import { LabelToolTip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { adSizeDisplay, numericHelper, toTitleCase, truncateString } from '@/common/helpers';
import MoreMenu from '@/components/menu/menu.component';
import { colors } from '@/lib/material-ui/theme';
import { useTheme } from '@/contexts/theme/useTheme.hook';
import { FileTextIcon } from '@/lib/icons';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';

type TGetAdUnitColumns = {
  hasInventoryEditAccess?: boolean;
  onEditClick: (row: AdSlot) => void;
  onAdUnitDetailsClick: (row: AdSlot) => void;
  onStatusChangeClick: (row: AdSlot) => void;
};

type TGetPlacementAdUnitColumns = {
  hasInventoryEditAccess?: boolean;
  createEditForm?: boolean;
  onAdUnitDetailsClick: (row: AdSlot) => void;
};

type TGetAdItemColumns = {};

export const getAdUnitColumns = (props: TGetAdUnitColumns) => {
  const { hasInventoryEditAccess, onEditClick, onAdUnitDetailsClick, onStatusChangeClick } = props;
  const selectedColor = useTheme();
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <LabelToolTip
          url={hasInventoryEditAccess ? `${ROUTES.INVENTORY.EDIT_AD_UNIT}/${info.row.original.id}` : undefined}
          label={info.getValue()}
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => <StatusChip label={info.getValue() ? StatusType.Active : StatusType.Inactive} />,
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('placementNames', {
      header: 'Placement',
      cell: info => {
        const placementNames = info.row.original.placementNames;
        if (placementNames) {
          return (
            <TableMoreItem
              title={placementNames[0]}
              options={placementNames.map((item: any) => {
                return {
                  label: item,
                };
              })}
            />
          );
        }
        return <TableMoreItem title="Unassigned" options={[]} />;
      },
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('slotType', {
      header: 'Ad Type',
      cell: info => toTitleCase(info.getValue() as string),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('adSize', {
      header: 'Ad Size',
      cell: info => {
        if (info.row.original.adSize && info.row.original.slotType === SlotType.Display) {
          return <p>{adSizeDisplay(info.getValue())}</p>;
        } else if (info.row.original.adSize) {
          return <p>{toTitleCase(info.getValue())}</p>;
        } else {
          return <p>Fluid Size</p>;
        }
      },
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('pageType', {
      header: 'Page Type',
      cell: info => toTitleCase(info.getValue()),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('requests', {
      header: 'Requests',
      cell: info => <Chip disabled label={numericHelper(info.getValue())} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      cell: info => <Chip disabled label={numericHelper(info.getValue())} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      cell: info => <Chip disabled label={numericHelper(info.getValue())} />,
      size: 120,
      enableSorting: true,
    }),
  );

  if (hasInventoryEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        size: 50,
        enableHiding: hasInventoryEditAccess,
        cell: ({ row }) => (
          <MoreMenu
            options={[
              {
                label: 'Edit Unit',
                onClick: () => onEditClick(row.original),
                'data-testid': 'inventory-edit-option',
              },
              {
                label: 'Ad Item Details',
                onClick: () => {
                  onAdUnitDetailsClick(row.original);
                },
              },
              {
                label: row.original.status ? 'Disable Unit' : 'Enable Unit',
                apply: (label: string) => (
                  <span
                    style={{
                      color: `${!row.original.status ? selectedColor.themeColorSecondaryDefault : colors.red400}`,
                    }}
                  >
                    {label}
                  </span>
                ),
                onClick: () => onStatusChangeClick(row.original),
                'data-testid': row.original.status ? 'inventory-disable-option' : 'inventory-edit-option',
              },
            ]}
          />
        ),
      }),
    );
  }
  return columns;
};

export const getPlacementAdUnitColumns = (props: TGetPlacementAdUnitColumns) => {
  const { hasInventoryEditAccess, createEditForm, onAdUnitDetailsClick } = props;
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Ad Unit',
      cell: info => (
        <LabelToolTip
          url={hasInventoryEditAccess ? `${ROUTES.INVENTORY.EDIT_AD_UNIT}/${info.row.original.id}` : undefined}
          label={info.getValue()}
        />
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('slotType', {
      header: 'Ad Type',
      cell: info => <Typography variant="body-regular">{toTitleCase(info.getValue())}</Typography>,
      size: 120,
      enableSorting: false,
    }),
  );

  if (createEditForm) {
    columns.push(
      columnHelper.display({
        id: 'details',
        header: 'Details',
        size: 50,
        cell: ({ row }) => (
          <FileTextIcon
            size={18}
            color={carterColors['links-blue']}
            onClick={e => {
              e.stopPropagation();
              onAdUnitDetailsClick(row.original);
            }}
          />
        ),
      }),
    );
  } else {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Details',
        size: 50,
        cell: ({ row }) => (
          <FileTextIcon
            size={18}
            color={carterColors['links-blue']}
            onClick={() => onAdUnitDetailsClick(row.original)}
          />
        ),
      }),
    );
  }

  return columns;
};

export type TAdSlotAdItemMapping = {
  adItemName: string;
  adItemStatus: StatusType;
  adItemId: string;
  campaignName: string;
  campaignId: string;
  advertiserName: string;
  advertiserId: string;
  adItemStartDate: string;
  adItemEndDate: string;
};

export const getAdItemDrawerColumns = (props: TGetAdItemColumns) => {
  const {} = props;
  const columnHelper = createColumnHelper<TAdSlotAdItemMapping>();
  const columns: ColumnDef<TAdSlotAdItemMapping, any>[] = [];

  columns.push(
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      size: 175,
      cell: info => (
        <LabelToolTip
          url={`${ROUTES.AD_ITEM.BASE}/${info.row.original.adItemId}`}
          label={info.row.original?.adItemName}
        />
      ),
    }),
    columnHelper.accessor('adItemStatus', {
      header: 'Status',
      size: 80,
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('adItemId', {
      header: 'Ad Item Id',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
      size: 120,
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('campaignId', {
      header: 'Campaign ID',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('advertiserId', {
      header: 'Advertiser ID',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('adItemStartDate', {
      header: 'Start Date',
      cell: ({ row }) => (
        <DateTime date={row.original.adItemStartDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
      ),
    }),
    columnHelper.accessor('adItemEndDate', {
      header: 'End Date',
      cell: ({ row }) => (
        <DateTime date={row.original.adItemEndDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime roundOff />
      ),
    }),
  );

  return columns;
};

export const getPlacementColumns = () => {
  const columnHelper = createColumnHelper<Placement>();
  const columns: ColumnDef<Placement, any>[] = [];

  columns.push(
    columnHelper.accessor('id', {
      header: 'ID',
      cell: ({ row }) => <Typography variant="body-regular">{row.original.id}</Typography>,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ row }) => (
        <Tooltip title={row.original.name ?? undefined}>{truncateString(row.original.name, 50)}</Tooltip>
      ),
    }),
  );
  return columns;
};

export const getAdvertiserColumns = () => {
  const columnHelper = createColumnHelper<any>();
  const columns: ColumnDef<any, any>[] = [];

  columns.push(
    columnHelper.accessor('id', {
      header: 'Advertiser Id',
      cell: info => <Typography variant="body-regular">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => <Typography trimLength={25}>{info.getValue()}</Typography>,
    }),
  );
  return columns;
};
