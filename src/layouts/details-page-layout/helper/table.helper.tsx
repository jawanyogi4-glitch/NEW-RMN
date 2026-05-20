import React from 'react';
import { carterColors, ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { TargetingPerformanceItem } from 'types';
import { LabelToolTip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { toTitleCase } from '@/common/helpers';
import ChannelPlatformMetrics from '../tabs/channel-platform-metrics.component';
import styles from '../styles/performance-tab-common.module.scss';

export interface ExpandConfig {
  expandedRows: Record<string, boolean>;
  onToggleExpand: (id: string) => void;
}

export const impressionChartColors = [
  carterColors['brand-400'],
  carterColors['green-500'],
  carterColors['yellow-700'],
  carterColors['orange-700'],
  carterColors['light-blue'],
  carterColors['purple'],
];

export const CampaignFilters = [
  { label: 'Impressions', value: 'IMPRESSIONS' },
  { label: 'Clicks', value: 'CLICKS' },
  { label: 'CTR', value: 'CTR' },
];

export const DeviceFilters = [
  { label: 'Desktop', value: 'DESKTOP' },
  { label: 'Mobile', value: 'MOBILE' },
  { label: 'Tablet', value: 'TABLET' },
  { label: 'TV', value: 'TV' },
];

export const OsFilters = [
  { label: 'IOS', value: 'iOS' },
  { label: 'Android', value: 'Android' },
  { label: 'Windows', value: 'Windows' },
  { label: 'MacOS', value: 'macOS' },
  { label: 'Other', value: 'Others' },
];

export const getChannelPerformanceColumns = (expandConfig?: ExpandConfig) => {
  const columnHelper = createColumnHelper<any>();
  const columns: ColumnDef<any, any>[] = [];

  if (expandConfig) {
    columns.push(
      columnHelper.display({
        id: 'expand',
        header: '',
        size: 40,
        enableSorting: false,
        cell: ({ row }) => {
          const data = row.original;
          if (data._isTotalRow) return null;
          if (row.original._isExpandedEmpty) {
            return (
              <div className={styles.expand_row}>
                <ChannelPlatformMetrics metrics={row.original._parentData?.platformMetrics ?? []} />
              </div>
            );
          }
          const id = data.channel as string;
          const isExpanded = expandConfig.expandedRows[id] ?? false;
          return (
            <button
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                expandConfig.onToggleExpand(id);
              }}
              className={styles.expand_icon}
            >
              {isExpanded ? (
                <ChevronDown size={16} color={carterColors['brand-600']} />
              ) : (
                <ChevronRight size={16} color={carterColors['brand-600']} />
              )}
            </button>
          );
        },
      }),
    );
  }

  columns.push(
    columnHelper.accessor('channel', {
      header: 'Cohort',
      enableSorting: true,
      cell: ({ row }) => {
        if (row.original._isExpandedEmpty) return null;
        if (row.original._isTotalRow)
          return (
            <Typography variant="body-bold" color={carterColors['brand-400']}>
              {row.original.channel}
            </Typography>
          );
        return <LabelToolTip label={toTitleCase(row.original.channel as string)} trimLength={20} />;
      },
    }),
    columnHelper.accessor('budget', {
      header: 'Budget',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />;
      },
    }),
    columnHelper.accessor('spend', {
      header: 'Spent',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />;
      },
    }),
    columnHelper.accessor('pacing', {
      header: 'Pacing',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="percentage" />;
      },
    }),
    columnHelper.accessor('impressions', {
      header: 'Imp',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />;
      },
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />;
      },
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="percentage" />;
      },
    }),
    columnHelper.accessor('cpm', {
      header: 'CPM $',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />;
      },
    }),
    columnHelper.accessor('cpc', {
      header: 'CPC $',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />;
      },
    }),
    columnHelper.accessor('conversions', {
      header: 'Conversion',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />;
      },
    }),
    columnHelper.accessor('reach', {
      header: 'Reach',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />;
      },
    }),
    columnHelper.accessor('frequency', {
      header: 'Frequency',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />;
      },
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ row, getValue }) => {
        if (row.original._isExpandedEmpty) return null;
        return <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />;
      },
    }),
  );

  return columns;
};

export const getCohortColumns = () => {
  const columnHelper = createColumnHelper<TargetingPerformanceItem>();
  const columns: ColumnDef<TargetingPerformanceItem, any>[] = [];
  columns.push(
    columnHelper.accessor('label', {
      header: 'Cohort',
      enableSorting: true,
      cell: ({ row }) => <LabelToolTip label={toTitleCase(row.original.label as string)} trimLength={20} />,
    }),

    columnHelper.accessor('impressions', {
      header: 'Imp',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('spend', {
      header: 'Spent',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('cpm', {
      header: 'CPM',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    // columnHelper.accessor('conversions', {
    //   header: 'Conv',
    //   enableSorting: true,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    // }),

    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
  );

  return columns;
};

const OFFSITE_TARGETING_SORT_FIELDS = new Set(['impressions', 'clicks', 'ctr', 'spend', 'roas', 'label']);

const OFFSITE_TARGETING_SORT_ALIASES: Record<string, string> = {
  name: 'label',
  spent: 'spend',
};

export const buildOffsiteTargetingPerformanceSortBy = (
  sortType: string | undefined,
  sortBy: string | undefined,
): string => {
  const st = sortType ?? '+';
  const raw = !sortBy || sortBy === 'name' ? 'label' : sortBy;
  const mapped = OFFSITE_TARGETING_SORT_ALIASES[raw] ?? raw;
  const field = OFFSITE_TARGETING_SORT_FIELDS.has(mapped) ? mapped : 'label';
  return `${st}${field}`;
};
