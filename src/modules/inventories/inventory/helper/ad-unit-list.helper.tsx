import {
  Badge,
  Chip,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  MoreMenu,
  OverflowList,
  Typography,
  carterColors,
  showSnackbar,
  type MoreMenuItem,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { AdSlot, Maybe, Platform, SlotType, StatusType } from 'types';
import { ADTYPE_FILTER_OPTIONS, STATUS_FILTER_MENU } from '@/common/picker-options';
import { SelectOption } from '@/types/common';
import ROUTES from '@/common/routes';
import { adSizeDisplay, numericHelper, toTitleCase } from '@/common/helpers';
import { getStatusChipIntent } from '@/common/status-chip.helper';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import { showCarterDialog } from '@/redux/actions';

export const PLATFORM_FILTER_ID = 'platform';
export const STATUS_FILTER_ID = 'status';
export const SLOT_TYPE_FILTER_ID = 'slotType';
export const PLATFORM_QUERY_KEY = 'platformId';
export const STATUS_QUERY_KEY = 'statusId';
export const SLOT_TYPE_QUERY_KEY = 'slotTypeId';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | [];
  queryStyle?: 'long' | 'short';
};

type SlotTypeConfigs = {
  adAssets?: Partial<{
    nativeFixed: string;
    nativeDynamic: string;
    displayAd: string;
    productAd: string;
    videoAd: string;
  }>;
};

export const getSlotTypesWithAssets = ({ adAssets }: SlotTypeConfigs) => {
  return [
    {
      id: '1',
      label: 'Native Fixed',
      value: SlotType.NativeFixed,
      image: adAssets?.nativeFixed,
    },
    {
      id: '5',
      label: 'Video',
      value: SlotType.Video,
      image: adAssets?.videoAd,
    },
    {
      id: '3',
      label: 'Product',
      value: SlotType.Product,
      image: adAssets?.productAd,
    },
    {
      id: '4',
      label: 'Display',
      value: SlotType.Display,
      image: adAssets?.displayAd,
    },
    {
      id: '2',
      label: 'Native Dynamic',
      value: SlotType.NativeDynamic,
      image: adAssets?.nativeDynamic,
    },
  ];
};

type PlatformConfigs = {
  platformList: Array<Maybe<Platform>>;
  assets: Partial<{
    app: string;
    mweb: string;
    web: string;
  }>;
};

export const getPlatformsWithAssets = ({ platformList, assets }: PlatformConfigs) => {
  return platformList.map(item => ({
    label: item?.name,
    id: item?.id,
    value: item?.id,
    image: (assets as any)?.[item?.type as string],
  }));
};

type GetAdUnitFilterGroupsArgs = {
  platformOptions: SelectOption<string>[];
};

export const getAdUnitFilterGroups = ({ platformOptions }: GetAdUnitFilterGroupsArgs): TableFilterGroup[] => [
  {
    id: 'ad-unit-filters',
    filters: [
      {
        id: PLATFORM_FILTER_ID,
        label: 'Platform',
        selectionMode: 'single' as const,
        list: {
          options: platformOptions.map(option => ({
            label: option.label,
            value: String(option.value),
          })),
          search: { enabled: true, placeholder: 'Search platforms' },
        },
      },
      {
        id: STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: STATUS_FILTER_MENU.filter(option => option.value !== 'all').map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: false },
        },
      },
      {
        id: SLOT_TYPE_FILTER_ID,
        label: 'Ad Type',
        selectionMode: 'single' as const,
        list: {
          options: ADTYPE_FILTER_OPTIONS.filter(option => option.value !== 'all').map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: true, placeholder: 'Search ad types' },
        },
      },
    ],
  },
];

export const getAdUnitFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const platform = getFilterQuery('platform');
  const platformValue = !Array.isArray(platform) ? platform?.value : undefined;
  if (platformValue && platformValue !== 'all') {
    value[PLATFORM_FILTER_ID] = [String(platformValue)];
  }

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue && statusValue !== 'all') {
    value[STATUS_FILTER_ID] = [statusValue];
  }

  const slotType = getFilterQuery('slotType');
  const slotTypeValue = !Array.isArray(slotType) ? slotType?.value : undefined;
  if (slotTypeValue && slotTypeValue !== 'all') {
    value[SLOT_TYPE_FILTER_ID] = [slotTypeValue];
  }

  return value;
};

export const getAdUnitFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedPlatform = value[PLATFORM_FILTER_ID]?.[0];
  const selectedStatus = value[STATUS_FILTER_ID]?.[0];
  const selectedSlotType = value[SLOT_TYPE_FILTER_ID]?.[0];

  return [
    {
      key: PLATFORM_QUERY_KEY,
      value: selectedPlatform ? { label: '', value: selectedPlatform } : [],
      queryStyle: 'short',
    },
    {
      key: STATUS_QUERY_KEY,
      value: selectedStatus ? { label: '', value: selectedStatus } : [],
      queryStyle: 'short',
    },
    {
      key: SLOT_TYPE_QUERY_KEY,
      value: selectedSlotType ? { label: '', value: selectedSlotType } : [],
      queryStyle: 'short',
    },
    {
      key: `${PLATFORM_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${STATUS_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${SLOT_TYPE_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

type GetPlacementFilterGroupsArgs = {
  platformOptions: SelectOption<string>[];
};

export const getPlacementFilterGroups = ({ platformOptions }: GetPlacementFilterGroupsArgs): TableFilterGroup[] => [
  {
    id: 'placement-filters',
    filters: [
      {
        id: PLATFORM_FILTER_ID,
        label: 'Platform',
        selectionMode: 'single' as const,
        list: {
          options: platformOptions.map(option => ({
            label: option.label,
            value: String(option.value),
          })),
          search: { enabled: true, placeholder: 'Search platforms' },
        },
      },
      {
        id: SLOT_TYPE_FILTER_ID,
        label: 'Ad Type',
        selectionMode: 'single' as const,
        list: {
          options: ADTYPE_FILTER_OPTIONS.filter(option => option.value !== 'all').map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: true, placeholder: 'Search ad types' },
        },
      },
    ],
  },
];

export const getPlacementFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const platform = getFilterQuery('platform');
  const platformValue = !Array.isArray(platform) ? platform?.value : undefined;
  if (platformValue && platformValue !== 'all') {
    value[PLATFORM_FILTER_ID] = [String(platformValue)];
  }

  const slotType = getFilterQuery('slotType');
  const slotTypeValue = !Array.isArray(slotType) ? slotType?.value : undefined;
  if (slotTypeValue && slotTypeValue !== 'all') {
    value[SLOT_TYPE_FILTER_ID] = [slotTypeValue];
  }

  return value;
};

export const getPlacementFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedPlatform = value[PLATFORM_FILTER_ID]?.[0];
  const selectedSlotType = value[SLOT_TYPE_FILTER_ID]?.[0];

  return [
    {
      key: PLATFORM_QUERY_KEY,
      value: selectedPlatform ? { label: '', value: selectedPlatform } : [],
      queryStyle: 'short',
    },
    {
      key: SLOT_TYPE_QUERY_KEY,
      value: selectedSlotType ? { label: '', value: selectedSlotType } : [],
      queryStyle: 'short',
    },
    {
      key: `${PLATFORM_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${SLOT_TYPE_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};

type GetAdUnitBulkActionItemsArgs = {
  selected: AdSlot[];
  onDisable: (selected: AdSlot[]) => void;
  onEnable: (selected: AdSlot[]) => void;
};

export const getAdUnitBulkActionItems = ({
  selected,
  onDisable,
  onEnable,
}: GetAdUnitBulkActionItemsArgs): MoreMenuItem[] => {
  if (!selected.length) return [];

  if (selected.every(item => item.status === true)) {
    return [
      {
        id: 'disable-ad-units',
        label: 'Disable Ad Unit(s)',
        variant: 'danger',
        onClick: () => onDisable(selected),
      },
    ];
  }

  if (selected.every(item => item.status === false)) {
    return [
      {
        id: 'enable-ad-units',
        label: 'Enable Ad Unit(s)',
        variant: 'brand',
        onClick: () => onEnable(selected),
      },
    ];
  }

  return [];
};

type AdUnitStatusContentProps = {
  message: string;
};

export const AdUnitStatusContent = ({ message }: AdUnitStatusContentProps) => (
  <Typography variant="body-default" color={carterColors['text-secondary']}>
    {message}
  </Typography>
);

type ShowUpdateAdUnitStatusDialogArgs = {
  adUnit: AdSlot;
  adSlotService: AdSlotService;
  onSuccess: () => void;
};

export const showUpdateAdUnitStatusDialog = ({
  adUnit,
  adSlotService,
  onSuccess,
}: ShowUpdateAdUnitStatusDialogArgs) => {
  const isActive = !!adUnit.status;
  showCarterDialog({
    title: isActive ? 'Disable Ad Unit?' : 'Enable Ad Unit?',
    variant: isActive ? 'error' : 'information',
    Content: AdUnitStatusContent,
    contentProps: {
      message: isActive
        ? 'This action will disable the ad unit and it will not be used to display future ads.'
        : 'This action will enable the ad unit.',
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: isActive ? 'confirm-disable' : 'confirm-enable',
        children: isActive ? 'Yes, Disable' : 'Yes, Enable',
        variant: 'primary',
        color: isActive ? 'negative' : undefined,
        testId: 'inventory-confirm-disable-button',
        onClick: () =>
          adSlotService
            .statusChangeAdSlotById(adUnit.id, !isActive)
            .then(() => {
              onSuccess();
              showSnackbar({
                message: 'Successfully updated ad unit status!',
                type: 'success',
                testId: 'inventory-disable-success-message',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

type ShowBulkUpdateAdUnitStatusDialogArgs = {
  selected: AdSlot[];
  enable: boolean;
  adSlotService: AdSlotService;
  onSuccess: () => void;
};

export const showBulkUpdateAdUnitStatusDialog = ({
  selected,
  enable,
  adSlotService,
  onSuccess,
}: ShowBulkUpdateAdUnitStatusDialogArgs) => {
  showCarterDialog({
    title: enable ? 'Enable Ad Units?' : 'Disable Ad Units?',
    variant: enable ? 'information' : 'error',
    Content: AdUnitStatusContent,
    contentProps: {
      message: enable
        ? 'This action will enable the selected ad units.'
        : 'This action will disable the selected ad units and they will not be used to display future ads',
    },
    actions: [
      { id: 'cancel', children: 'Cancel', variant: 'secondary' },
      {
        id: enable ? 'confirm-enable' : 'confirm-disable',
        children: enable ? 'Yes, Enable' : 'Yes, Disable',
        variant: 'primary',
        color: enable ? undefined : 'negative',
        testId: 'inventory-confirm-disable-button',
        onClick: () =>
          adSlotService
            .multiStatusChangeAdSlotById(selected, enable)
            .then(res => {
              onSuccess();
              showSnackbar({
                message: res.msg ?? 'Successfully updated ad unit status!',
                type: 'success',
              });
            })
            .catch(() => {}),
      },
    ],
  });
};

type TGetAdUnitColumns = {
  hasInventoryEditAccess?: boolean;
  onEditClick: (row: AdSlot) => void;
  onAdUnitDetailsClick: (row: AdSlot) => void;
  onStatusChangeClick: (row: AdSlot) => void;
};

export const getAdUnitColumns = (props: TGetAdUnitColumns) => {
  const { hasInventoryEditAccess, onEditClick, onAdUnitDetailsClick, onStatusChangeClick } = props;
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info =>
        hasInventoryEditAccess ? (
          <HyperLink
            href={`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${info.row.original.id}`}
            variant="body-medium"
            length={30}
          >
            {info.getValue() ?? ''}
          </HyperLink>
        ) : (
          <Typography variant="body-medium" length={30}>
            {info.getValue() ?? ''}
          </Typography>
        ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      cell: info => (
        <Typography variant="body-medium" length={20}>
          {info.getValue() ?? '--'}
        </Typography>
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => (
        <Chip
          label={toTitleCase(info.getValue() ? StatusType.Active : StatusType.Inactive)}
          intent={getStatusChipIntent(info.getValue())}
          size="small"
        />
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('placementNames', {
      header: 'Placement',
      cell: info => {
        const placementNames = info.row.original.placementNames ?? [];
        if (placementNames.length > 0) {
          return (
            <OverflowList items={placementNames as string[]} getLabel={item => item} variant="body-medium" noWrap />
          );
        }
        return (
          <Typography variant="body-medium" color={carterColors['text-secondary']}>
            Unassigned
          </Typography>
        );
      },
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('slotType', {
      header: 'Ad Type',
      cell: info => <Typography variant="body-medium">{toTitleCase(info.getValue() as string)}</Typography>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('adSize', {
      header: 'Ad Size',
      cell: info => {
        if (info.row.original.adSize && info.row.original.slotType === SlotType.Display) {
          return <Typography variant="body-medium">{adSizeDisplay(info.getValue())}</Typography>;
        }
        if (info.row.original.adSize) {
          return <Typography variant="body-medium">{toTitleCase(info.getValue())}</Typography>;
        }
        return <Typography variant="body-medium">Fluid Size</Typography>;
      },
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('pageType', {
      header: 'Page Type',
      cell: info => <Typography variant="body-medium">{toTitleCase(info.getValue())}</Typography>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('requests', {
      header: 'Requests',
      cell: info => <Badge size="medium">{numericHelper(info.getValue())}</Badge>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      cell: info => <Badge size="medium">{numericHelper(info.getValue())}</Badge>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      cell: info => <Badge size="medium">{numericHelper(info.getValue())}</Badge>,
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
            data-testid="inventory-more-options"
            triggerAriaLabel="Ad unit options"
            items={[
              {
                id: 'edit-unit',
                label: 'Edit Unit',
                onClick: () => onEditClick(row.original),
              },
              {
                id: 'ad-item-details',
                label: 'Linked Ad Items',
                onClick: () => onAdUnitDetailsClick(row.original),
              },
              {
                id: 'toggle-status',
                label: row.original.status ? 'Disable Unit' : 'Enable Unit',
                variant: row.original.status ? 'danger' : 'brand',
                onClick: () => onStatusChangeClick(row.original),
              },
            ]}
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

export const getAdItemDrawerColumns = () => {
  const columnHelper = createColumnHelper<TAdSlotAdItemMapping>();
  const columns: ColumnDef<TAdSlotAdItemMapping, any>[] = [];

  columns.push(
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      size: 175,
      cell: info => (
        <HyperLink href={`${ROUTES.AD_ITEM.BASE}/${info.row.original.adItemId}`} variant="body-medium" length={30}>
          {info.row.original?.adItemName ?? ''}
        </HyperLink>
      ),
    }),
    columnHelper.accessor('adItemStatus', {
      header: 'Status',
      size: 80,
      cell: info => (
        <Chip label={toTitleCase(info.getValue())} intent={getStatusChipIntent(info.getValue())} size="small" />
      ),
    }),
    columnHelper.accessor('adItemId', {
      header: 'Ad Item Id',
      cell: info => <Typography variant="body-medium">{info.getValue()}</Typography>,
      size: 120,
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      cell: info => (
        <Typography variant="body-medium" length={25}>
          {info.getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('campaignId', {
      header: 'Campaign ID',
      cell: info => <Typography variant="body-medium">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
      cell: info => (
        <Typography variant="body-medium" length={25}>
          {info.getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('advertiserId', {
      header: 'Advertiser ID',
      cell: info => <Typography variant="body-medium">{info.getValue()}</Typography>,
    }),
    columnHelper.accessor('adItemStartDate', {
      header: 'Start Date',
      cell: ({ row }) => (
        <DateTime date={row.original.adItemStartDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
      ),
    }),
    columnHelper.accessor('adItemEndDate', {
      header: 'End Date',
      cell: ({ row }) => (
        <DateTime date={row.original.adItemEndDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} roundOff />
      ),
    }),
  );

  return columns;
};
