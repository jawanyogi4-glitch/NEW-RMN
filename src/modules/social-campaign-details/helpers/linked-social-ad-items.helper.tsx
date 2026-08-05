import { Chip, ColumnDef, createColumnHelper, Tooltip } from 'shyftlabs-dsl';
import { ChannelCode, DspChannel, Maybe, UnifiedAdItem } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import { formatNumberWithSuffix, getCompletedRemainingDays, toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { LabelToolTip } from '@/components/tooltip';
import MoreMenu from '@/components/menu/menu.component';
import { getAdItemOptionsSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import DataTracker from '@/components/data-grid/data-tracker/data-tracker.component';
import { InfoIcon } from '@/lib/icons';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { budgetDivideByHundred } from '@/common/social.helper';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';

interface TLinkedOffsiteAdItemColumns {
  hasEditAccess?: boolean;
  onEditClick: (adItem: UnifiedAdItem) => void;
  onSuspendClick: (adItem: UnifiedAdItem, handleConfirmSuccess?: (() => void) | undefined) => void;
  onStatusClick: (adItem: UnifiedAdItem, handleConfirmSuccess?: (() => void) | undefined) => void;
  onViewClick: (adItem: UnifiedAdItem) => void;
  isEditable?: boolean;
  filteringDSPChannelCode?: ChannelCode;
  dspChannels?: Maybe<Array<Maybe<DspChannel>>>;
}

export const getLinkedSocialAdItemColumns = (options: TLinkedOffsiteAdItemColumns) => {
  const {
    onEditClick,
    onSuspendClick,
    onStatusClick,
    onViewClick,
    hasEditAccess,
    isEditable,
    filteringDSPChannelCode,
    dspChannels,
  } = options;
  const columnHelper = createColumnHelper<UnifiedAdItem>();
  const columns: ColumnDef<UnifiedAdItem, any>[] = [];

  columns.push(
    columnHelper.accessor('id', {
      header: 'ID',
      enableSorting: true,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,
      cell: ({ row }) => (
        <LabelToolTip
          label={row.original.name as string}
          trimLength={20}
          url={`${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${row.original.id}`}
        />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ({ row }) => getStatusChipForSocialCampaign(row.original),
    }),
    columnHelper.display({
      header: 'Channels',
      enableSorting: false,
      cell: ({ row }) => {
        return (
          <div className="channel-logo-container">
            {row.original.adAccounts
              ? row.original.adAccounts.map(data => {
                  const isInactive = filteringDSPChannelCode && data?.dspCode !== filteringDSPChannelCode;

                  const matchingChannel = dspChannels?.find(channel => channel?.code === data?.dspCode);
                  const logoSrc = isInactive ? matchingChannel?.inactiveLogoUrl ?? data?.logoUrl : data?.logoUrl;

                  return (
                    <img
                      className="channel-logo channel-logo-medium"
                      key={data?.dspCode}
                      src={logoSrc ?? ''}
                      alt={`${data?.dspCode} logo`}
                    />
                  );
                })
              : '--'}
          </div>
        );
      },
    }),
    columnHelper.accessor('adTypes', {
      header: 'Ad Item Type',
      cell: ({ row }) => (
        <TableMoreItem options={row.original.adTypes?.map(item => ({ label: toTitleCase(item ?? '') })) ?? []} />
      ),
    }),
    columnHelper.display({
      header: 'Time Elapsed',
      enableSorting: false,
      cell: ({ row }) => {
        const { completed, difference, diffType } = getCompletedRemainingDays({
          startDate: row.original.startDate,
          endDate: row.original.endDate,
        });
        return <DataTracker startValue={Math.max(completed, 0)} endValue={difference} postText={diffType} />;
      },
    }),
    columnHelper.display({
      header: 'Ad Spend / Total Budget',
      enableSorting: false,
      cell: ({ row }) => {
        const totalBudget = budgetDivideByHundred(row.original?.lifetimeBudget || 0);
        const adSpent = budgetDivideByHundred(row.original?.totalSpend ?? row.original?.spend ?? 0);
        return (
          <DataTracker
            startValue={adSpent}
            endValue={totalBudget}
            tooltipProps={{
              isVisible: ({ percentage }) => percentage >= 80,
              title: '80% or more of the budget is consumed',
              type: 'warning',
            }}
            valueFormatter={value => `$${formatNumberWithSuffix(value as number, 2)}`}
          />
        );
      },
    }),
    ...(['totalSpend', 'mediaCost', 'platformCost', 'totalCost'] as const).map(key =>
      columnHelper.accessor(key, {
        header: key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()),
        enableSorting: true,
        cell: ({ row, getValue }) => (
          <NumericHelper
            value={budgetDivideByHundred(
              Number(key === 'totalSpend' ? row.original.totalSpend ?? row.original.spend ?? 0 : getValue() ?? 0),
            )}
            mode="currency"
            showTooltip
          />
        ),
      }),
    ),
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
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('cpc', {
      header: 'Average CPC',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  );
  if (isEditable) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        enableSorting: false,
        cell: ({ row }) => {
          if (row.original.status === 'ARCHIVED') {
            return (
              <Tooltip title="Ad Item not actionable">
                <InfoIcon />
              </Tooltip>
            );
          }

          const options = getAdItemOptionsSocialCampaign(row.original, {
            onEditClick,
            onStatusClick,
            onSuspendClick,
            onViewClick,
            hasEditPermission: hasEditAccess,
          });

          return <MoreMenu options={options} />;
        },
      }),
    );
  }

  return columns;
};
