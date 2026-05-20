import React from 'react';
import { ColumnDef, createColumnHelper, StatusChip, carterColors, Typography, CarterRadio } from 'shyftlabs-dsl';
import { OffsiteCreative } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';

export const getCreativesColumns = (
  onCreativeClick?: (creativeId: string) => void,
  selectedCreativeId?: string,
): ColumnDef<OffsiteCreative, any>[] => {
  const columnHelper = createColumnHelper<OffsiteCreative>();

  return [
    columnHelper.accessor('name', {
      header: 'Creative Name',
      size: 300,
      cell: info => {
        const isSelected = selectedCreativeId === info.row.original.id;
        if (onCreativeClick) {
          return (
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
              onClick={() => onCreativeClick(info.row.original.id || '')}
              role="button"
            >
              <Typography
                variant="body-semibold"
                color={isSelected ? carterColors['brand-600'] : carterColors['text-800']}
              >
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

    columnHelper.display({
      header: 'Preview',
      size: 100,
      meta: { align: 'center' },
      cell: info => (
        <CarterRadio
          checked={selectedCreativeId === info.row.original.id}
          onClick={() => onCreativeClick?.(info.row.original.id || '')}
        />
      ),
    }),

    columnHelper.accessor('adType', {
      header: 'Type',
      size: 120,
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-700']}>
          {info.getValue() || '--'}
        </Typography>
      ),
    }),

    columnHelper.accessor('size', {
      header: 'Size',
      size: 140,
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-700']}>
          {info.getValue()?.join(', ') || '--'}
        </Typography>
      ),
    }),

    columnHelper.accessor('status', {
      header: 'Status',
      size: 120,
      cell: info => <StatusChip label={info.getValue() || ''} />,
    }),

    columnHelper.accessor('impressions', {
      header: 'Impressions',
      size: 120,
      cell: info => <NumericHelper value={info.getValue()} mode="none" showTooltip />,
    }),

    columnHelper.accessor('clicks', {
      header: 'Clicks',
      size: 100,
      cell: info => <NumericHelper value={info.getValue()} mode="none" showTooltip />,
    }),

    columnHelper.accessor('ctr', {
      header: 'CTR',
      size: 100,
      cell: info => <NumericHelper value={info.getValue()} mode="percentage" showTooltip />,
    }),

    columnHelper.accessor('spend', {
      header: 'Spend',
      size: 120,
      cell: info => (
        <NumericHelper value={budgetDivideByHundred(info.getValue())} config={{ trimTo: 2 }} showTooltip />
      ),
    }),

    columnHelper.accessor('lastSyncedAt', {
      header: 'Last Synced',
      size: 150,
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  ];
};
