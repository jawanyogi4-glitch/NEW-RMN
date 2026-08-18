import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Tooltip, Typography } from 'shyftlabs-dsl';
import { EnumUnifiedCampaignStatus, Maybe, StatusType, UnifiedAdItem, UnifiedCampaign, UnifiedCreative } from 'types';
import ROUTES from '@/common/routes';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import { isCampaignActionAllowed, toTitleCase } from '@/common/helpers';
import MoreMenu from '@/components/menu/menu.component';
import { InfoIcon } from '@/lib/icons';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { budgetDivideByHundred, getSocialCostColumnHeader, SOCIAL_COST_METRIC_KEYS } from '@/common/social.helper';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import styles from '../styles/social-campaign-list.module.scss';

type TGetSocialCampaignColumns = {
  isAdvertiser?: boolean;
  hasEditPermission?: boolean;
  onSocialEditClick: (campaign: UnifiedCampaign) => void;
  onStatusClick: (campaign: UnifiedCampaign) => void;
  onSuspendClick: (campaign: UnifiedCampaign) => void;
  channelCode?: string;
};

export const getStatusChipForSocialCampaign = (item?: Maybe<UnifiedCampaign | UnifiedAdItem | UnifiedCreative>) => {
  const isActive = item?.status === EnumUnifiedCampaignStatus.Active;
  const hasSecondaryStatus = item?.secondaryStatus !== null;
  const isOnline = item?.secondaryStatus?.includes('ONLINE');
  return (
    <Tooltip title={item?.secondaryStatus}>
      <StatusChip
        label={item?.status as string}
        {...(isActive &&
          hasSecondaryStatus && {
            icon: <div className={styles.live_icon} data-online={isOnline} />,
            tooltip: toTitleCase(item.secondaryStatus ?? ''),
          })}
      />
    </Tooltip>
  );
};

export const getSocialCampaignColumns = (options: TGetSocialCampaignColumns) => {
  const { isAdvertiser, hasEditPermission, onSocialEditClick, onStatusClick, onSuspendClick, channelCode } = options;
  const columnHelper = createColumnHelper<UnifiedCampaign>();
  const columns: ColumnDef<UnifiedCampaign, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'U. Campaign Name',
      enableSorting: true,
      cell: ({ getValue, row }) => (
        <LabelToolTip
          url={`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${row.original.id}`}
          label={getValue()}
          trimLength={20}
        />
      ),
    }),
    columnHelper.accessor('id', {
      enableSorting: true,
      header: 'U. Campaign ID',
      cell: ({ getValue }) => <Chip key={`unified-campaign-id-${getValue()}`} label={getValue()} disabled />,
    }),
    columnHelper.accessor('brandName', {
      header: 'Advertiser Name',
      enableSorting: false,
      cell: ({ getValue }) => (getValue() ? <Typography trimLength={20}>{getValue()}</Typography> : '-'),
    }),
    columnHelper.accessor('brandId', {
      header: 'Advertiser ID',
      enableSorting: true,
      cell: ({ getValue }) =>
        getValue() ? <Chip key={`advertiser-id-${getValue()}`} label={getValue()} disabled /> : '-',
    }),
  );

  if (!channelCode) {
    columns.push(
      columnHelper.display({
        header: 'Channels',
        enableSorting: false,
        cell: ({ row }) => {
          return (
            <div className="channel-logo-container">
              {row.original.dspChannels && row.original.dspChannels.length > 0
                ? row.original.dspChannels.map(channel => (
                    <img
                      key={channel?.id}
                      src={channel?.logoUrl ?? ''}
                      className="channel-logo channel-logo-large"
                      alt={`${channel?.name ?? 'Channel'} logo`}
                    />
                  ))
                : '--'}
            </div>
          );
        },
      }),
    );
  }

  if (channelCode) {
    columns.push(
      columnHelper.display({
        id: 'dspCampaignName',
        header: () => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>DSP - Campaign Name</span>
            <Tooltip title="This shows the campaign name as it appears on the DSP platform.">
              <InfoIcon size={12} style={{ cursor: 'help' }} />
            </Tooltip>
          </div>
        ),
        enableSorting: false,
        cell: ({ row }) => <LabelToolTip label={row.original.dspCampaignName || '-'} trimLength={20} />,
      }),
      columnHelper.display({
        header: 'DSP - Campaign ID',
        enableSorting: false,
        cell: ({ row }) =>
          !!row.original.dspCampaignId ? (
            <Chip
              key={`channel-campaign-id-${row.original.dspCampaignId}`}
              label={row.original.dspCampaignId || '-'}
              disabled
            />
          ) : (
            '-'
          ),
      }),
      columnHelper.display({
        header: 'Advertiser (DSP)',
        enableSorting: false,
        cell: ({ row }) => <Typography trimLength={20}>{row.original.brandName || '-'}</Typography>,
      }),
      columnHelper.display({
        header: 'Seat IDs',
        enableSorting: false,
        id: 'seatIds',
        cell: ({ row }) => {
          return <TableMoreItem noWrap options={row.original.seatIds?.map(item => ({ label: item })) ?? []} />;
        },
      }),
    );
  }

  columns.push(
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ({ row }) => getStatusChipForSocialCampaign(row.original),
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),

    columnHelper.display({
      id: 'budget',
      header: () => <RoundingTooltip>Ad Spend vs Budget</RoundingTooltip>,
      size: 240,
      cell: ({ row }) => {
        const data = row.original as any;
        const total = budgetDivideByHundred(data.totalBudget);
        const spent = budgetDivideByHundred(data.spend ?? 0);
        const progress = total > 0 ? (spent / total) * 100 : 0;
        const isHighUsage = progress > 85;

        return (
          <div className={styles.budget_container}>
            <div className={styles.budget_text_row}>
              <NumericHelper value={spent} config={{ trimTo: 2 }} showTooltip />
              <span> / </span>
              <NumericHelper value={total} config={{ trimTo: 2 }} showTooltip />
            </div>
            <div className={styles.progress_bar_container}>
              <div
                className={`${styles.progress_bar_fill} ${isHighUsage ? styles.high_usage : styles.normal_usage}`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>
        );
      },
    }),
    ...SOCIAL_COST_METRIC_KEYS.map(key =>
      columnHelper.accessor(key, {
        header: getSocialCostColumnHeader(key),
        enableSorting: true,
        cell: ({ getValue }) => (
          <NumericHelper value={budgetDivideByHundred(Number(getValue() ?? 0))} mode="currency" showTooltip />
        ),
      }),
    ),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('ctr', {
      header: () => <RoundingTooltip>CTR</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    }),
    columnHelper.accessor('revenue', {
      header: () => <RoundingTooltip>Revenue</RoundingTooltip>,
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" fallback="--" />,
    }),
    columnHelper.accessor('roas', {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" fallback="--" />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      enableSorting: false,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      enableSorting: false,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created At',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      header: 'Options',
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const isNotActionable = [StatusType.Pending].includes(row.status as StatusType);
        if (isNotActionable || !hasEditPermission) {
          return <MoreMenu options={[]} />;
        }
        if (!row?.brandId) {
          return (
            <Tooltip title="Campaign not actionable">
              <InfoIcon />
            </Tooltip>
          );
        }
        const options: any[] = [];
        /* TYPE ISSUE TO BE RESOLVED */
        if (isCampaignActionAllowed(row as any, isAdvertiser)) {
          if (![StatusType.Inactive, StatusType.Completed].includes(row.status as StatusType)) {
            options.push({
              label: 'Edit Campaign',
              apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
              onClick: () => onSocialEditClick(row),
            });
          }

          if ([StatusType.Active, StatusType.Paused].includes(row.status as StatusType)) {
            options.push({
              label: row.status === StatusType.Paused ? 'Resume Campaign' : 'Pause Campaign',
              onClick: () => onStatusClick(row),
              apply: (label: string) => (
                <Typography
                  color={row.status === StatusType.Active ? carterColors['yellow-700'] : carterColors['green-700']}
                >
                  {label}
                </Typography>
              ),
            });
          }

          if (row.status !== StatusType.Inactive) {
            options.push({
              label: 'Mark Inactive',
              apply: (label: string) => <Typography color={carterColors['red-700']}>{label}</Typography>,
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

export const getArchivedSocialCampaignColumns = () => {
  const columnHelper = createColumnHelper<UnifiedCampaign>();
  const columns: ColumnDef<UnifiedCampaign, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'U. Campaign Name',
      cell: ({ getValue, row }) => (
        <LabelToolTip
          url={`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${row.original.id}`}
          label={getValue()}
          trimLength={20}
        />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'U. Campaign ID',
      cell: ({ getValue }) => <Chip key={`archived-campaign-id-${getValue()}`} label={getValue() || '-'} disabled />,
    }),
    columnHelper.accessor('brandName', {
      header: 'Advertiser Name',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue() || '-'}</Typography>,
    }),
    columnHelper.accessor('brandId', {
      header: 'Advertiser ID',
      enableSorting: true,
      cell: ({ getValue }) => <Chip key={`archived-advertiser-id-${getValue()}`} label={getValue() || '-'} disabled />,
    }),
    columnHelper.display({
      id: 'dspChannels',
      header: 'Channels',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="channel-logo-container">
          {row.original.dspChannels && row.original.dspChannels.length > 0
            ? row.original.dspChannels.map(channel => (
                <img
                  key={channel?.id}
                  src={channel?.logoUrl ?? ''}
                  className="channel-logo channel-logo-large"
                  alt={`${channel?.name ?? 'Channel'} logo`}
                />
              ))
            : '--'}
        </div>
      ),
    }),
    ...SOCIAL_COST_METRIC_KEYS.map(key =>
      columnHelper.accessor(key, {
        header: getSocialCostColumnHeader(key),
        enableSorting: true,
        cell: ({ getValue }) => (
          <NumericHelper value={budgetDivideByHundred(Number(getValue() ?? 0))} mode="currency" showTooltip />
        ),
      }),
    ),
    columnHelper.display({
      id: 'seatIds',
      header: 'Seat IDs',
      enableSorting: false,
      cell: ({ row }) => <TableMoreItem noWrap options={row.original.seatIds?.map(item => ({ label: item })) ?? []} />,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    // columnHelper.accessor('totalBudget', {
    //   header: 'Total Budget',
    //   enableSorting: true,
    //   cell: ({ getValue, row }) => (
    //     <ItemWithWarning
    //       label={numericHelper(budgetDivideByHundred(getValue()), { append: '$', trimTo: 2, defaultValue: '$0' })}
    //       warning={getBudgetConsumptionWarning(Number(row.original) / 100)}
    //     />
    //   ),
    // }),
    columnHelper.display({
      id: 'budget',
      header: () => <RoundingTooltip>Ad Spend vs Budget</RoundingTooltip>,
      size: 240,
      cell: ({ row }) => {
        const data = row.original as any;
        const total = budgetDivideByHundred(data.totalBudget);
        const spent = budgetDivideByHundred(data.spend ?? 0);
        const progress = total > 0 ? (spent / total) * 100 : 0;
        const isHighUsage = progress > 85;

        return (
          <div className={styles.budget_container}>
            <div className={styles.budget_text_row}>
              <NumericHelper value={spent} config={{ trimTo: 2 }} showTooltip />
              <span> / </span>
              <NumericHelper value={total} config={{ trimTo: 2 }} showTooltip />
            </div>
            <div className={styles.progress_bar_container}>
              <div
                className={`${styles.progress_bar_fill} ${isHighUsage ? styles.high_usage : styles.normal_usage}`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ({ getValue, row }) => <StatusChip label={getValue()} isLive={row.original.status === StatusType.Active} />,
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('ctr', {
      header: () => <RoundingTooltip>CTR</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    }),
    columnHelper.accessor('roas', {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" fallback="--" />,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created At',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  );
  return columns;
};
