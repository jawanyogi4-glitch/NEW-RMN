import React from 'react';
import { ColumnDef, StatusChip, carterColors, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { OffsiteAdItem } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { RoundingTooltip } from '@/components/tooltip';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import styles from '../styles/campaign-overview-drawer.module.scss';

export const getCampaignAdItemsColumns = (
  onAdItemClick?: (adItemId: string) => void,
): ColumnDef<OffsiteAdItem, any>[] => {
  const columnHelper = createColumnHelper<OffsiteAdItem>();

  return [
    columnHelper.accessor('name', {
      header: 'Name',
      size: 240,
      cell: info => {
        if (onAdItemClick) {
          return (
            <div className={styles.name} onClick={() => onAdItemClick(info.row.original.id || '')} role="button">
              <Typography variant="body-semibold" color={carterColors['brand-600']}>
                {info.getValue() || '--'}
              </Typography>
            </div>
          );
        }
        return (
          <Typography variant="body-semibold" color={carterColors['text-800']}>
            {info.getValue() || '--'}
          </Typography>
        );
      },
    }),

    columnHelper.accessor('status', {
      header: 'Status',
      size: 134,
      cell: info => <StatusChip label={info.getValue() || ''} />,
    }),

    columnHelper.accessor('startDate', {
      header: 'Start Date',
      size: 160,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      size: 160,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),

    columnHelper.display({
      id: 'budget',
      header: () => <RoundingTooltip>Remaining vs Total Budget</RoundingTooltip>,
      size: 248,
      cell: ({ row }) => {
        const data = row.original;
        const total = budgetDivideByHundred(data.lifetimeBudget || 0);
        const remaining = budgetDivideByHundred(data.remainingBudget || 0);
        const spent = total - remaining;
        const progress = total > 0 ? (spent / total) * 100 : 0;

        // Color logic: green (0-70%), yellow (70-85%), red (85-100%)
        let progressColor = carterColors['green-500'];
        if (progress > 85) {
          progressColor = carterColors['red-500'];
        } else if (progress > 70) {
          progressColor = '#FFC857'; // Yellow
        }

        return (
          <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8, alignItems: 'center' }}>
              <span>
                <NumericHelper value={remaining} config={{ trimTo: 2 }} showTooltip />
              </span>
              <Typography variant="body-regular" color={carterColors['text-800']}>
                /
              </Typography>
              <NumericHelper value={total} config={{ trimTo: 2 }} showTooltip />
            </div>
            <div
              style={{
                height: 6,
                background: carterColors['grey-300'],
                borderRadius: 10,
                overflow: 'hidden',
                width: '100%',
              }}
            >
              <div
                style={{
                  width: `${Math.min(progress, 100)}%`,
                  height: '100%',
                  background: progressColor,
                  borderRadius: 10,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      },
    }),

    columnHelper.accessor('totalSpend', {
      header: 'Total Spend',
      size: 138,
      cell: info => (
        <NumericHelper
          value={budgetDivideByHundred(Number(info.row.original.totalSpend ?? info.row.original.spend ?? 0))}
          config={{ trimTo: 2 }}
          showTooltip
        />
      ),
    }),

    ...(['mediaCost', 'platformCost', 'totalCost'] as const).map(key =>
      columnHelper.accessor(key, {
        header: key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()),
        size: 138,
        cell: info => (
          <NumericHelper value={budgetDivideByHundred(Number(info.getValue() ?? 0))} config={{ trimTo: 2 }} showTooltip />
        ),
      }),
    ),

    columnHelper.accessor('clicks', {
      header: 'Clicks',
      size: 120,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} mode="none" showTooltip />,
    }),

    columnHelper.accessor('ctr', {
      header: 'CTR',
      size: 120,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} mode="percentage" showTooltip />,
    }),

    columnHelper.accessor('ecpm', {
      header: 'eCPM',
      size: 120,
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
      size: 120,
      cell: info => <NumericHelper value={budgetDivideByHundred(info.getValue())} config={{ trimTo: 2 }} showTooltip />,
    }),

    columnHelper.accessor('impressions', {
      header: 'Impressions',
      size: 140,
      cell: info => <NumericHelper value={info.getValue()} mode="none" showTooltip />,
    }),
  ];
};
