import React from 'react';
import { ColumnDef, createColumnHelper, Chip, Typography, formatNumberWithSuffix, carterColors } from 'carter-dsl';
import { EstimatedPerformanceChannel, MediaPlanOverviewAdItem, MediaPlanOverviewChannel } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { numericHelper } from '@/common/helpers';
import { budgetDivideByHundred } from '@/common/social.helper';
import DataTracker from '@/components/data-grid/data-tracker/data-tracker.component';

export interface BudgetDistributionRow {
  name?: string | null;
  bidStrategy?: string | null;
  target?: any | null;
  goalBid?: number | null;
  actualBid?: number | null;
  budget?: number | null;
  totalBudget?: number | null;
  color?: string;
  subRows?: BudgetDistributionRow[];
}

export const mapBudgetDistributionRows = (
  channels: MediaPlanOverviewChannel[],
  colorMap: Record<string, string> = {},
  totalBudget?: number | null,
): BudgetDistributionRow[] =>
  channels.map(ch => {
    const channelBudget = ch.budget != null ? Number(ch.budget) : null;
    return {
      name: ch.channelName,
      bidStrategy: ch.bidStrategy,
      target: ch.target,
      goalBid: ch.goalBid != null ? Number(ch.goalBid) : null,
      actualBid: ch.actualBid != null ? Number(ch.actualBid) : null,
      budget: channelBudget,
      totalBudget: totalBudget ?? null,
      color: ch.dspCode ? colorMap[ch.dspCode] : undefined,
      subRows: (ch.adItems ?? [])
        .filter((item): item is MediaPlanOverviewAdItem => item != null)
        .map(item => ({
          name: item.name,
          bidStrategy: item.bidStrategy,
          target: item.target,
          goalBid: item.goalBid != null ? Number(item.goalBid) : null,
          actualBid: item.actualBid != null ? Number(item.actualBid) : null,
          budget: item.budget != null ? Number(item.budget) : null,
          totalBudget: channelBudget,
          color: item.dspCode ? colorMap[item.dspCode] : undefined,
        })),
    };
  });

const budgetDistributionColumnHelper = createColumnHelper<BudgetDistributionRow>();

export const getBudgetDistributionColumns = (): ColumnDef<BudgetDistributionRow, any>[] => [
  budgetDistributionColumnHelper.accessor('name', {
    header: 'Channel Name',
    size: 500,
    cell: ({ getValue }) => <Typography length={100}>{getValue() ?? '--'}</Typography>,
  }),
  budgetDistributionColumnHelper.display({
    id: 'bidStrategyDisplay',
    header: 'Bid Strategy',
    size: 160,
    meta: { align: 'center' },
    cell: ({ row }) => {
      const strategy = row.original.bidStrategy;
      const target = row.original.target != null ? Number(row.original.target) : null;
      if (!strategy) return <Typography>'--'</Typography>;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
          <Chip label={strategy} />
          {target != null && (
            <Typography>
              Target {numericHelper(budgetDivideByHundred(target), { append: '$', appendPosition: 'start', trimTo: 2 })}
            </Typography>
          )}
        </div>
      );
    },
  }),
  budgetDistributionColumnHelper.accessor('goalBid', {
    header: 'Goal CPM',
    size: 160,
    cell: ({ getValue }) => <NumericHelper value={budgetDivideByHundred(getValue())} mode="currency" fallback="--" />,
  }),
  budgetDistributionColumnHelper.accessor('actualBid', {
    header: 'Actual CPM',
    size: 160,
    cell: ({ getValue }) => <NumericHelper value={budgetDivideByHundred(getValue())} mode="currency" fallback="--" />,
  }),
  budgetDistributionColumnHelper.display({
    id: 'budgetDisplay',
    header: 'Budget',
    size: 160,
    cell: ({ row }) => {
      return (
        <DataTracker
          startValue={budgetDivideByHundred(row.original?.budget || 0)}
          endValue={budgetDivideByHundred(row.original?.totalBudget || 0)}
          trackerColor={carterColors['neutral-500']}
          valueFormatter={value => `$${formatNumberWithSuffix(value as number, 2)}`}
        />
      );
    },
  }),
];

const estimatedPerformanceColumnHelper = createColumnHelper<EstimatedPerformanceChannel>();

type EstimatedPerformanceOverall = Pick<
  EstimatedPerformanceChannel,
  'budgetCents' | 'estimatedImpressions' | 'estimatedClicks' | 'estimatedCtr' | 'estimatedRoas'
>;

/**
 * `showSummaryRow` renders the footer as a second, independent `<table>` (own colgroup,
 * synced by scroll listener) that only gets `table-layout: fixed` when row expansion uses
 * `subRows`. Without that, each table's auto-layout distributes the fill-width surplus
 * across columns based on its own row content, so the two tables can drift out of sync
 * pixel-wise. Pinning every cell/footer's content to its column's exact `size` keeps each
 * column's preferred width identical in both tables, so the surplus is split the same way.
 */
const FixedWidthCell: React.FC<{ width: number; align?: 'start' | 'end'; children: React.ReactNode }> = ({
  width,
  align = 'start',
  children,
}) => (
  <div style={{ width, display: 'flex', justifyContent: align === 'end' ? 'flex-end' : 'flex-start' }}>{children}</div>
);

export const getEstimatedPerformanceColumns = (
  overall?: EstimatedPerformanceOverall | null,
): ColumnDef<EstimatedPerformanceChannel, any>[] => [
  estimatedPerformanceColumnHelper.accessor('channelName', {
    header: 'Channel',
    size: 500,
    cell: ({ getValue }) => <Typography length={20}>{getValue() ?? '--'}</Typography>,
    footer: () => <Typography variant="body-strong">Overall</Typography>,
  }),
  estimatedPerformanceColumnHelper.accessor('budgetCents', {
    header: 'Budget',
    size: 100,
    meta: { align: 'center' },
    cell: ({ getValue }) => <NumericHelper value={budgetDivideByHundred(getValue())} mode="currency" fallback="--" />,
    footer: () => (
      <FixedWidthCell width={100}>
        <NumericHelper value={budgetDivideByHundred(overall?.budgetCents)} mode="currency" fallback="--" />
      </FixedWidthCell>
    ),
  }),
  estimatedPerformanceColumnHelper.accessor('estimatedImpressions', {
    header: 'Est. Impressions',
    size: 100,
    meta: { align: 'center' },
    cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" fallback="--" />,
    footer: () => (
      <FixedWidthCell width={100}>
        <NumericHelper value={overall?.estimatedImpressions} mode="none" fallback="--" />
      </FixedWidthCell>
    ),
  }),
  estimatedPerformanceColumnHelper.accessor('estimatedClicks', {
    header: 'Est. Clicks',
    size: 100,
    meta: { align: 'center' },
    cell: ({ getValue }) => (
      <FixedWidthCell width={100}>
        <NumericHelper value={getValue()} mode="none" fallback="--" />
      </FixedWidthCell>
    ),
    footer: () => (
      <FixedWidthCell width={100}>
        <NumericHelper value={overall?.estimatedClicks} mode="none" fallback="--" />
      </FixedWidthCell>
    ),
  }),
  estimatedPerformanceColumnHelper.accessor('estimatedCtr', {
    header: 'CTR',
    size: 100,
    meta: { align: 'center' },
    cell: ({ getValue }) => (
      <NumericHelper value={getValue() * 100} mode="percentage" fallback="--" config={{ trimTo: 2 }} />
    ),
    footer: () => (
      <NumericHelper
        value={overall?.estimatedCtr != null ? overall.estimatedCtr * 100 : undefined}
        mode="percentage"
        fallback="--"
        config={{ trimTo: 2 }}
      />
    ),
  }),
  estimatedPerformanceColumnHelper.accessor('estimatedRoas', {
    header: 'ROAS',
    size: 100,
    meta: { align: 'end' },
    cell: ({ getValue }) => (
      <FixedWidthCell width={100} align="end">
        {numericHelper(getValue(), { append: 'x', trimTo: 2, appendPosition: 'end' })}
      </FixedWidthCell>
    ),
    footer: () => (
      <FixedWidthCell width={100} align="end">
        {overall?.estimatedRoas != null
          ? numericHelper(overall.estimatedRoas, { append: 'x', trimTo: 2, appendPosition: 'end' })
          : '--'}
      </FixedWidthCell>
    ),
  }),
];
