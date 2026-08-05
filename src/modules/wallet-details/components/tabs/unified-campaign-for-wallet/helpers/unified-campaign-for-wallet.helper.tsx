import {
  Badge,
  Chip,
  type ChipIntent,
  ColumnDef,
  HyperLink,
  NumericDisplay,
  Typography,
  createColumnHelper,
  type TableFilterGroup,
  type TableFilterValue,
} from 'carter-dsl';
import { GetUnifiedCampaignsByWalletIdQuery, StatusType } from 'types';
import ROUTES from '@/common/routes';
import { toTitleCase } from '@/common/helpers';
import { CAMPAIGN_ARCHIVED_STATUS, SOCIAL_CAMPAIGN_STATUS } from '@/common/picker-options';
import RoundingHeader from '@/modules/wallets/wallet/components/rounding-header/rounding-header.component';
import styles from '../unified-campaign-for-wallet.module.scss';

export const STATUS_FILTER_ID = 'status';
export const CHANNEL_FILTER_ID = 'channelCodes';
export const STATUS_QUERY_KEY = 'statusId';
export const CHANNEL_QUERY_KEY = 'channelCodesId';

const UNIFIED_CAMPAIGN_STATUS_OPTIONS = [...SOCIAL_CAMPAIGN_STATUS, ...CAMPAIGN_ARCHIVED_STATUS];

type WalletUnifiedCampaignRow = NonNullable<
  GetUnifiedCampaignsByWalletIdQuery['getUnifiedCampaignsByWalletId']['content'][number]
>;

export type WalletUnifiedCampaignTableRow = {
  id?: string;
  name?: string;
  status?: string | null;
  totalSpend?: number | null;
  adSpend?: number | null;
  mediaFees?: number | null;
  platformFees?: number | null;
  billedToDate?: number | null;
  channelDetails?: WalletUnifiedCampaignRow['channelDetails'];
  channelCode?: string;
  channelName?: string | null;
  logoUrl?: string | null;
  _isChannel?: boolean;
  subRows?: WalletUnifiedCampaignTableRow[];
};

type ChannelOption = {
  label: string;
  value: string;
};

type GetUnifiedCampaignFilterGroupsArgs = {
  channelOptions: ChannelOption[];
  isLoadingChannels?: boolean;
};

const getStatusChipIntent = (status?: string | null): ChipIntent => {
  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    case StatusType.Completed:
      return 'neutral';
    case StatusType.Paused:
    case StatusType.Draft:
      return 'warning';
    default:
      return 'neutral';
  }
};

const ChannelLogoList = ({ logos }: { logos?: Array<string | null | undefined> }) => {
  const validLogos = logos?.filter((url): url is string => Boolean(url));
  if (!validLogos?.length) {
    return <Typography variant="body-medium">--</Typography>;
  }

  return (
    <div className={styles.channel_logos}>
      {validLogos.map(url => (
        <img key={url} src={url} alt="Channel logo" />
      ))}
    </div>
  );
};

export const getUnifiedCampaignForWalletColumns = () => {
  const columnHelper = createColumnHelper<WalletUnifiedCampaignTableRow>();

  const columns: ColumnDef<WalletUnifiedCampaignTableRow, any>[] = [
    columnHelper.accessor('id', {
      header: 'ID',
      size: 100,
      enableSorting: false,
      cell: info => {
        if (info.row.original._isChannel) {
          return null;
        }
        return <Badge size="medium">{info.getValue() ?? '--'}</Badge>;
      },
    }),
    columnHelper.display({
      id: 'name',
      header: 'Name',
      size: 240,
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;

        if (data._isChannel) {
          return <Typography variant="body-strong">{data.channelName || data.name || '--'}</Typography>;
        }

        return (
          <HyperLink href={`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${data.id}`} variant="body-medium" length={30}>
            {data.name || '--'}
          </HyperLink>
        );
      },
    }),
    columnHelper.display({
      id: 'channel',
      header: 'Channel',
      size: 120,
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;

        if (data._isChannel) {
          return <ChannelLogoList logos={[data.logoUrl]} />;
        }

        return <ChannelLogoList logos={data.channelDetails?.map(channel => channel.logoUrl)} />;
      },
    }),
    columnHelper.display({
      id: 'status',
      header: 'Status',
      size: 120,
      enableSorting: false,
      cell: ({ row }) => {
        if (row.original._isChannel) {
          return null;
        }

        return (
          <Chip
            label={toTitleCase(row.original.status ?? '') || '--'}
            intent={getStatusChipIntent(row.original.status)}
            size="small"
          />
        );
      },
    }),
    columnHelper.display({
      id: 'totalSpend',
      header: () => <RoundingHeader>Total Spend</RoundingHeader>,
      size: 140,
      meta: { label: 'Total Spend' },
      enableSorting: false,
      cell: ({ row }) => {
        if (row.original._isChannel) {
          return <Typography variant="body-medium">--</Typography>;
        }

        return (
          <NumericDisplay value={row.original.totalSpend} fallback="--" trimTo={2} showTooltip variant="body-medium" />
        );
      },
    }),
    columnHelper.display({
      id: 'adSpend',
      header: () => <RoundingHeader>Ad Spend</RoundingHeader>,
      size: 140,
      meta: { label: 'Ad Spend' },
      enableSorting: false,
      cell: ({ row }) => (
        <NumericDisplay value={row.original.adSpend} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.display({
      id: 'mediaFees',
      header: () => <RoundingHeader>Media fees</RoundingHeader>,
      size: 140,
      meta: { label: 'Media fees' },
      enableSorting: false,
      cell: ({ row }) => (
        <NumericDisplay value={row.original.mediaFees} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.display({
      id: 'platformFees',
      header: () => <RoundingHeader>Platform fees</RoundingHeader>,
      size: 140,
      meta: { label: 'Platform fees' },
      enableSorting: false,
      cell: ({ row }) => (
        <NumericDisplay value={row.original.platformFees} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.display({
      id: 'billedToDate',
      header: () => <RoundingHeader>Billed to date</RoundingHeader>,
      size: 140,
      meta: { label: 'Billed to date' },
      enableSorting: false,
      cell: ({ row }) => (
        <NumericDisplay value={row.original.billedToDate} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
  ];

  return columns;
};

export const mapUnifiedCampaignsToTableRows = (
  content: WalletUnifiedCampaignRow[] | null | undefined,
): WalletUnifiedCampaignTableRow[] => {
  if (!content) return [];

  return content.map(campaign => ({
    ...campaign,
    subRows: (campaign.channelDetails ?? []).map(channel => ({
      channelCode: channel.channelCode ?? undefined,
      channelName: channel.channelName,
      logoUrl: channel.logoUrl,
      status: channel.status,
      totalSpend: channel.totalSpend,
      adSpend: channel.adSpend,
      mediaFees: channel.mediaFees,
      platformFees: channel.platformFees,
      billedToDate: channel.billedToDate,
      _isChannel: true,
    })),
  }));
};

export const getUnifiedCampaignFilterGroups = ({
  channelOptions,
  isLoadingChannels,
}: GetUnifiedCampaignFilterGroupsArgs): TableFilterGroup[] => [
  {
    id: 'unified-campaign-filters',
    filters: [
      {
        id: CHANNEL_FILTER_ID,
        label: 'Channel',
        selectionMode: 'single',
        list: {
          options: channelOptions,
          loading: isLoadingChannels,
          search: { enabled: true, placeholder: 'Search channels' },
        },
      },
      {
        id: STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'multiple',
        list: {
          options: UNIFIED_CAMPAIGN_STATUS_OPTIONS.map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: false },
        },
      },
    ],
  },
];

export const getUnifiedCampaignFilterValue = (
  getRegularQuery: (key: string) => string | undefined,
): TableFilterValue => {
  const value: TableFilterValue = {};

  const channel = getRegularQuery(CHANNEL_QUERY_KEY);
  if (channel) {
    value[CHANNEL_FILTER_ID] = [channel];
  }

  const status = getRegularQuery(STATUS_QUERY_KEY);
  if (status) {
    const statuses = status.split(',').filter(Boolean);
    if (statuses.length > 0) {
      value[STATUS_FILTER_ID] = statuses;
    }
  }

  return value;
};

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | Array<{ label: string; value: string }>;
  queryStyle?: 'long' | 'short';
};

export const getUnifiedCampaignFilterUpdates = (value: TableFilterValue): FilterUpdate[] => {
  const selectedChannel = value[CHANNEL_FILTER_ID]?.[0];
  const selectedStatuses = (value[STATUS_FILTER_ID] ?? []).filter(Boolean);

  return [
    {
      key: CHANNEL_QUERY_KEY,
      value: selectedChannel ? { label: '', value: selectedChannel } : [],
      queryStyle: 'short',
    },
    {
      key: STATUS_QUERY_KEY,
      value: selectedStatuses.length ? { label: '', value: selectedStatuses.join(',') } : [],
      queryStyle: 'short',
    },
    // Clear legacy name params from the previous filter query format.
    {
      key: `${CHANNEL_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
    {
      key: `${STATUS_FILTER_ID}Name`,
      value: [],
      queryStyle: 'short',
    },
  ];
};
