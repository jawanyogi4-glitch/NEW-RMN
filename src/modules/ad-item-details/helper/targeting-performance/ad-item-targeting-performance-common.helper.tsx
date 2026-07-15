import { carterColors, ColumnDef, createColumnHelper, StatusChip, Tooltip, Typography } from 'shyftlabs-dsl';
import {
  AdItem,
  AdItemTargetingPerformance,
  AdItemTargetingPerformanceByIdQuery,
  Maybe,
  PerformanceMatchingType,
  TargetingSourceType,
} from 'types';
import { Sparkles, InfoIcon } from '@/lib/icons';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { AI_TOOLTIP_TITLE } from '@/common/constants';
import styles from '../../component/ad-item-targeting-performance-v2/ad-item-targeting-performance-v2.module.scss';

const DEFAULT_BID_MULTIPLIER = 1;

export type TargetingPerformanceColumnOptions = {
  showBidMultiplier?: boolean;
  adItem?: Maybe<AdItem>;
};

const formatMultiplierLabel = (value?: number | null) => {
  const multiplier = value ?? DEFAULT_BID_MULTIPLIER;
  return `${Number.parseFloat(String(multiplier))}x`;
};

const getFinalBid = (avgBid: number, bidMultiplier?: number | null) =>
  Number.parseFloat((avgBid * (bidMultiplier ?? DEFAULT_BID_MULTIPLIER)).toFixed(2));

export const getAdItemTargetingPerformanceCommonColumns = (
  multipliersArgs?: TargetingPerformanceColumnOptions | undefined,
) => {
  const { showBidMultiplier = false, adItem } = multipliersArgs ?? {};
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const columns: ColumnDef<AdItemTargetingPerformance, any>[] = [
    columnHelper.accessor('creativeIds', {
      header: 'Creative ID',
      enableSorting: true,
      cell: ({ row: { original } }) => (
        <TableMoreItem options={(original.creativeIds ?? []).map(item => ({ label: item }))} />
      ),
    }),
    columnHelper.accessor('creativeNames', {
      header: 'Creative Name',
      enableSorting: true,
      cell: ({ row: { original } }) => (
        <TableMoreItem options={(original.creativeNames ?? []).map(item => ({ label: item }))} />
      ),
    }),
    columnHelper.accessor('matchingType', {
      header: 'Targeting Type',
      enableSorting: false,
      cell: ({ getValue }) => {
        const isAdItemTargeting = getValue() === PerformanceMatchingType.AdItem;
        return (
          <StatusChip
            label={isAdItemTargeting ? 'Ad Item' : 'Creative'}
            variant={isAdItemTargeting ? 'pending' : 'active'}
          />
        );
      },
    }),
    columnHelper.accessor('adRevenue', {
      header: 'Ad Revenue',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="currency" />,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('sharePercentageTotalImpressions', {
      header: 'Share of Total Impressions',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="percentage" />,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Total Impressions',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Total Clicks',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'Avg CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="percentage" />,
    }),
    columnHelper.accessor('avgPosition', {
      header: 'Avg Position',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('avgBid', {
      header: 'Avg Bid',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('totalAdSpent', {
      header: 'Total Ad Spend',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
  ];
  if (showBidMultiplier) {
    columns.push({
      header: 'Bid Multi',
      enableSorting: false,
      cell: ({ row: { original } }) => {
        const multiplier = original.bidMultiplier ?? DEFAULT_BID_MULTIPLIER;
        const isCreative = original.matchingType === PerformanceMatchingType.Creative;
        const creativeName = (original.creativeNames ?? []).join(', ');

        return (
          <div className={styles.bid_multi_cell}>
            <Typography variant="body-semibold">{formatMultiplierLabel(multiplier)}</Typography>
            {isCreative && (
              <Tooltip
                variant="warning"
                title={`A greater multiplier may be applied by ${creativeName || 'this creative'}.`}
              >
                <span className={styles.bid_multi_info_icon}>
                  <InfoIcon size={14} color={carterColors['orange-700']} />
                </span>
              </Tooltip>
            )}
          </div>
        );
      },
    });
    columns.push({
      header: 'Final Bid',
      enableSorting: false,
      cell: ({ row: { original } }) => (
        <NumericHelper
          value={getFinalBid(adItem?.goalTarget ?? 0, original.bidMultiplier)}
          showTooltip
          mode="currency"
        />
      ),
    });
  }
  return columns;
};

export const TitleWithSparkle: React.FC<{
  name?: Maybe<Array<string>>;
  isGenerated?: boolean;
  toolTipTitle?: string;
}> = ({ name = [], isGenerated, toolTipTitle = 'System Generated' }) => {
  return (
    <div className={styles.targeting_name_container}>
      <TableMoreItem options={(name ?? []).map(item => ({ label: item }))} />
      {isGenerated && (
        <Tooltip
          title={
            <>
              <Sparkles size={16} strokeWidth={2} color={carterColors['green-500']} aria-hidden />
              <Typography>{toolTipTitle}</Typography>
            </>
          }
          variant="system"
        >
          <div className={styles.sparkle_container}>
            <Sparkles size={14} color={carterColors['green-500']} />
          </div>
        </Tooltip>
      )}
    </div>
  );
};

export const getAdItemTargetingPerformanceKeywordColumns = (multipliersArgs: TargetingPerformanceColumnOptions) => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const nameColumn = columnHelper.accessor('name', {
    header: 'Keyword Name',
    enableSorting: true,
    cell: ({ row: { original } }) => (
      <TitleWithSparkle
        name={original.name}
        isGenerated={original.targetingSourceType === TargetingSourceType.Auto}
        toolTipTitle={AI_TOOLTIP_TITLE.KEYWORD}
      />
    ),
  });

  const columns: ColumnDef<AdItemTargetingPerformance, any>[] =
    getAdItemTargetingPerformanceCommonColumns(multipliersArgs);
  columns.unshift(nameColumn);
  return columns;
};

export const getAdItemTargetingPerformanceCategoryColumns = (multipliersArgs: TargetingPerformanceColumnOptions) => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const nameColumn = columnHelper.accessor('name', {
    header: 'Category Name',
    enableSorting: true,
    cell: ({ row: { original } }) => (
      <TitleWithSparkle
        name={original.name}
        isGenerated={original.targetingSourceType === TargetingSourceType.Auto}
        toolTipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
      />
    ),
  });

  const columns: ColumnDef<AdItemTargetingPerformance, any>[] =
    getAdItemTargetingPerformanceCommonColumns(multipliersArgs);
  columns.unshift(nameColumn);
  return columns;
};

export const getAdItemTargetingPerformanceAdTagColumns = () => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const columns: ColumnDef<AdItemTargetingPerformance, any>[] = getAdItemTargetingPerformanceCommonColumns();
  columns.unshift(
    columnHelper.accessor('name', {
      header: 'Ad Tag Name',
      cell: ({ row: { original } }) => <TableMoreItem options={(original.name ?? []).map(item => ({ label: item }))} />,
    }),
  );
  return columns;
};

export const getHeatmapDataForAdItemTargetingPerformance = (
  data: Maybe<AdItemTargetingPerformanceByIdQuery> | undefined,
) => {
  if (data?.adItemTargetingPerformanceById?.content) {
    return (
      data.adItemTargetingPerformanceById.content?.map(item => ({
        name: item?.name?.join(',') ?? '',
        value: item?.totalImpressions ?? 0,
        percentage: `${item?.sharePercentageTotalImpressions?.toString() || 0}%`,
        matchingType: item?.matchingType,
      })) ?? []
    );
  }
  return [];
};
