import React from 'react';
import { ColumnDef, StatusChip, carterColors, createColumnHelper, CarterSwitch, Typography } from 'shyftlabs-dsl';
import { Row } from '@tanstack/react-table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { OffsiteCampaign, OffsiteAdItem } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import SocialChannel from '@/components/social-channel/social-channel.component';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { toTitleCase } from '@/common/helpers';
import styles from '../styles/channel-status.module.scss';
import { isChannelStatusNonInteractive } from './channel-edit.helper';

export interface OffsiteCampaignWithAdItems extends OffsiteCampaign {
  subRows?: OffsiteAdItem[];
  isExpanded?: boolean;
  isLoading?: boolean;
  adItemCount?: number;
}

type TableRowData = OffsiteCampaignWithAdItems | OffsiteAdItem;

type ColumnConfig = {
  handleChannelStatus: (row: OffsiteCampaign, status: string) => void;
  handleAdItemStatus: (row: OffsiteAdItem, status: string) => void;
  onExpandRow: (row: Row<OffsiteCampaignWithAdItems>) => void;
  onCampaignClick?: (campaignId: string) => void;
  onAdItemClick?: (adItemId: string, campaignId?: string, campaignName?: string) => void;
};

export const getChannelStatusColumns = (config: ColumnConfig): ColumnDef<TableRowData, any>[] => {
  const { handleChannelStatus, handleAdItemStatus, onExpandRow, onCampaignClick, onAdItemClick } = config;
  const columnHelper = createColumnHelper<TableRowData>();

  const isCampaign = (row: Row<TableRowData>) => (row.original as any)._isCampaign === true;
  const isAdItem = (row: Row<TableRowData>) => (row.original as any)._isAdItem === true;

  return [
    columnHelper.display({
      id: 'name',
      header: 'Channel Campaign Name',
      size: 276,
      cell: ({ row }) => {
        const data = row.original as any;
        const hasSubRows = isCampaign(row) && (data.adItemCount ?? 0) > 0;
        const canExpand = hasSubRows;
        const isLastAdItem = data._isLastAdItem === true;

        return (
          <div className={`${styles.name_cell_wrapper} ${isAdItem(row) ? styles.ad_item : ''}`}>
            {canExpand ? (
              <button
                onClick={e => {
                  e.stopPropagation();
                  onExpandRow(row as Row<OffsiteCampaignWithAdItems>);
                }}
                className={styles.expand_button}
                disabled={data.isLoading}
              >
                {data.isExpanded ? (
                  <ChevronDown size={20} color={carterColors['brand-600']} />
                ) : (
                  <ChevronRight size={20} color={carterColors['brand-600']} />
                )}
              </button>
            ) : isCampaign(row) ? (
              <div className={styles.expand_spacer} />
            ) : isAdItem(row) ? (
              <div className={`${styles.ad_item_connector} ${isLastAdItem ? styles.last : ''}`}>
                <div className={styles.connector_line} />
              </div>
            ) : null}
            {isCampaign(row) && onCampaignClick ? (
              <LabelToolTip
                label={data.name || '--'}
                labelClassName={styles.link_field}
                onClick={() => onCampaignClick(data.id)}
              />
            ) : isAdItem(row) && onAdItemClick ? (
              <LabelToolTip
                label={data.name || '--'}
                labelClassName={styles.link_field}
                onClick={() => onAdItemClick(data.id, data._campaignId, data._campaignName)}
              />
            ) : (
              <Typography variant="body-semibold" color={carterColors['text-800']}>
                {data.name || '--'}
              </Typography>
            )}
          </div>
        );
      },
    }),

    columnHelper.display({
      id: 'toggle',
      header: '',
      size: 60,
      cell: ({ row }) => {
        const data = row.original;
        const isActive = data.nextAction === 'PAUSED';
        const isInActive = data.nextAction === 'NONE' || isChannelStatusNonInteractive(data.status);

        return (
          <CarterSwitch
            id={`status-switch-${data.id}`}
            checked={isActive}
            disabled={isInActive}
            size="small"
            onChange={e => {
              const newStatus = e.target.checked ? 'ACTIVE' : 'PAUSED';
              if (isCampaign(row)) handleChannelStatus(data as OffsiteCampaign, newStatus);
              else handleAdItemStatus(data as OffsiteAdItem, newStatus);
            }}
          />
        );
      },
    }),

    columnHelper.accessor('status', {
      header: 'Status',
      size: 134,
      cell: info => <StatusChip label={info.getValue() || ''} />,
    }),

    columnHelper.accessor('dspChannel', {
      header: 'Channel',
      size: 140,
      cell: ({ row }) => (
        <SocialChannel
          redirectUrl={row.original.status !== 'UNKNOWN' ? row.original._links?.self?.href : undefined}
          name={row.original.dspChannelName}
          logoUrl={row.original.dspLogoUrl as string}
        />
      ),
    }),

    columnHelper.display({
      id: 'adType',
      header: 'Ad Types',
      size: 100,
      cell: ({ row }) => {
        const adTypes =
          'adTypes' in row.original ? row.original.adTypes ?? [] : (row.original as OffsiteAdItem).adType ?? [];
        return <TableMoreItem noWrap options={adTypes.map(item => ({ label: toTitleCase(item ?? '') })) ?? []} />;
      },
    }),

    columnHelper.display({
      id: 'adId',
      header: 'Ad. ID',
      size: 100,
      cell: ({ row }) => (
        <div className={styles.ad_id_badge}>
          <Typography variant="body-regular">
            {isCampaign(row) ? row.original.dspId || '--' : row.original.dspId || '--'}
          </Typography>
        </div>
      ),
    }),

    columnHelper.display({
      id: 'unifiedAdItemNames',
      header: 'Unified Ad Item',
      size: 200,
      cell: info => {
        const data = info.row.original as any;
        return (
          <>
            <TableMoreItem
              options={
                isCampaign(info.row) && data.unifiedAdItemNames
                  ? data.unifiedAdItemNames.map((item: string) => {
                      return {
                        label: item,
                      };
                    })
                  : []
              }
            />
          </>
        );
      },
      enableSorting: false,
    }),

    columnHelper.accessor('startDate', {
      header: 'Start Date',
      size: 150,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),

    columnHelper.accessor('endDate', {
      header: 'End Date',
      size: 150,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),

    columnHelper.display({
      id: 'budget',
      header: () => <RoundingTooltip>Total Spent vs Budget</RoundingTooltip>,
      size: 240,
      cell: ({ row }) => {
        const data = row.original as any;
        const total = budgetDivideByHundred(isCampaign(row) ? data.totalBudget : data.lifetimeBudget);
        const spent = budgetDivideByHundred(data.totalSpend ?? data.spend ?? 0);
        const progress = total > 0 ? (spent / total) * 100 : 0;
        const isHighUsage = progress > 85;

        return (
          <div className={styles.budget_container}>
            <div className={styles.budget_text_row}>
              <NumericHelper value={spent} config={{ trimTo: 2 }} showTooltip />
              <span>/</span>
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

    ...['totalSpend', 'mediaCost', 'platformCost', 'totalCost'].map(key =>
      columnHelper.accessor(key as any, {
        header: key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()),
        size: 140,
        cell: info => (
          <NumericHelper
            value={budgetDivideByHundred(
              Number(
                key === 'totalSpend'
                  ? (info.row.original as any).totalSpend ?? (info.row.original as any).spend ?? 0
                  : info.getValue() ?? 0,
              ),
            )}
            config={{ trimTo: 2 }}
            showTooltip
          />
        ),
      }),
    ),

    columnHelper.accessor('impressions', {
      header: 'Impressions',
      size: 120,
      cell: info => <NumericHelper value={info.getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      size: 120,
      cell: info => <NumericHelper value={info.getValue()} mode="none" showTooltip />,
    }),

    columnHelper.accessor('ctr', {
      header: 'CTR',
      size: 100,
      cell: info => <NumericHelper value={info.getValue()} mode="percentage" showTooltip />,
    }),

    columnHelper.accessor('revenue', {
      header: 'Revenue',
      size: 100,
      cell: info => <NumericHelper value={info.getValue()} mode="none" fallback="0" />,
    }),
    columnHelper.accessor('ecpm', {
      header: 'CPM',
      size: 100,
      cell: info => (
        <NumericHelper
          value={budgetDivideByHundred(info.getValue())}
          config={{ trimTo: 2 }}
          mode="currency"
          showTooltip
        />
      ),
    }),
    columnHelper.accessor('ecpc', {
      header: 'CPC',
      size: 100,
      cell: info => (
        <NumericHelper
          value={budgetDivideByHundred(info.getValue())}
          config={{ trimTo: 2 }}
          mode="currency"
          showTooltip
        />
      ),
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      size: 100,
      cell: info => <NumericHelper value={info.getValue()} mode="percentage" showTooltip />,
    }),
    columnHelper.accessor('conversions', {
      header: 'Conversions',
      size: 100,
      cell: info => <NumericHelper value={info.getValue()} mode="none" />,
    }),
    columnHelper.accessor('lastUpdatedAt', {
      header: 'Updated At',
      size: 150,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  ];
};
