import {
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
import { AdItem, StatusType } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import { AD_PRIORITY, STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW } from '@/common/picker-options';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import RoundingHeader from '@/modules/wallets/wallet/components/rounding-header/rounding-header.component';
import { RMNToolTip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import { SelectOption } from '@/types/common';
import styles from '../wallet-ad-item.module.scss';

export const STATUS_FILTER_ID = 'status';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

const getStatusChipIntent = (status?: string | null, isLive?: boolean): ChipIntent => {
  if (isLive) return 'positive';

  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    case StatusType.Completed:
      return 'neutral';
    case StatusType.Paused:
    case StatusType.Draft:
    case StatusType.Pending:
      return 'warning';
    case StatusType.Denied:
      return 'negative';
    default:
      return 'neutral';
  }
};

const LiveStatusIndicator = ({ isLive }: { isLive: boolean }) => (
  <RMNToolTip title={isLive ? 'Online' : 'Offline'}>
    <span className={styles.live_indicator} data-live={isLive} aria-label={isLive ? 'Online' : 'Offline'} />
  </RMNToolTip>
);

export const getWalletAdItemColumns = () => {
  const columnHelper = createColumnHelper<AdItem>();
  const columns: ColumnDef<AdItem, any>[] = [
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <HyperLink href={`${ROUTES.AD_ITEM.BASE}/${info.row.original.id}`} variant="body-medium" length={45}>
          {info.getValue() ?? ''}
        </HyperLink>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => {
        const status = info.getValue();
        const isLive = info.row.original.isLive;
        const showLiveIndicator = status === StatusType.Active && isLive !== undefined && isLive !== null;

        return (
          <Chip
            label={toTitleCase(status ?? '') || '--'}
            intent={getStatusChipIntent(status, !!isLive)}
            size="small"
            icon={showLiveIndicator ? <LiveStatusIndicator isLive={!!isLive} /> : undefined}
          />
        );
      },
      enableSorting: true,
    }),
    columnHelper.accessor('priority', {
      header: 'Priority',
      cell: info => (
        <Typography variant="body-medium">{AD_PRIORITY[Math.max(0, (info.getValue() ?? 1) - 1)] ?? '--'}</Typography>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: info =>
        info.getValue() ? (
          <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <Typography variant="body-medium">--</Typography>
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: info =>
        info.getValue() ? (
          <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <Typography variant="body-medium">--</Typography>
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('totalBudget', {
      header: () => <RoundingHeader>Budget</RoundingHeader>,
      meta: { label: 'Budget' },
      cell: info => (
        <NumericDisplay value={info.getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingHeader>Ad Spend</RoundingHeader>,
      meta: { label: 'Ad Spend' },
      cell: info => (
        <NumericDisplay value={info.getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('currentBidAmount', {
      header: () => <RoundingHeader>Remaining</RoundingHeader>,
      meta: { label: 'Remaining' },
      cell: info => (
        <NumericDisplay value={info.getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: false,
    }),
  ];

  return columns;
};

export const getWalletAdItemFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'ad-item-filters',
    filters: [
      {
        id: STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single',
        list: {
          options: STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW.filter(option => option.value !== 'all').map(option => ({
            label: option.label,
            value: option.value,
          })),
          search: { enabled: true, placeholder: 'Search status' },
        },
      },
    ],
  },
];

export const getWalletAdItemFilterValue = (getFilterQuery: (key: string) => FilterQueryValue): TableFilterValue => {
  const value: TableFilterValue = {};
  const status = getFilterQuery(STATUS_FILTER_ID);
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue && statusValue !== 'all') {
    value[STATUS_FILTER_ID] = [statusValue];
  }
  return value;
};
