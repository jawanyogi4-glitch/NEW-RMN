import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import {
  YieldGroupStatusType,
  YieldGroupAdvertisersPerformance,
  YieldGroupPerformance,
  YieldGroupResource,
  YieldInventoryAdTagPerformance,
  YieldSspPerformance,
  YieldGroupPerformanceByIdQuery,
  YieldGroupAdTagsResponse,
} from 'types';
import { useRouter } from 'next/router';
import { numericHelper, toTitleCase } from '@/common/helpers';
import ArrowPositive from '@/assets/images/social/arrowPositive.svg';

import DollarPositive from '@/assets/images/social/dollarPositive.svg';
import EyeWarning from '@/assets/images/social/eyeWarning.svg';
import WalletNegative from '@/assets/images/social/walletNegative.svg';
import ArrowWarning from '@/assets/images/social/arrowWarning.svg';
import MoreMenu, { MenuItemProps } from '@/components/menu/menu.component';
import ROUTES from '@/common/routes';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import LabelToolTip from '@/components/tooltip/label-tooltip/label-tooltip.component';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';
import { CustomizedLabelProps, PerformanceTitle } from './yield.interface';

export const getTopAdvertisersColumnsYield = () => {
  const columnHelper = createColumnHelper<YieldGroupAdvertisersPerformance>();
  const columns: ColumnDef<YieldGroupAdvertisersPerformance, any>[] = [];

  columns.push(
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',

      enableSorting: false,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    // columnHelper.accessor('shareOfTotalImpressions', {
    //   header: 'Share of Total Impressions',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    // }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Total Spend',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    // columnHelper.accessor('shareOfTotalSpend', {
    //   header: 'Share of Total Spend',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    // }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  return columns;
};

export const getTopPerformingColumnsYield = () => {
  const columnHelper = createColumnHelper<YieldGroupPerformance>();
  const columns: ColumnDef<YieldGroupPerformance, any>[] = [];
  columns.push(
    columnHelper.accessor('yieldGroupName', {
      header: 'Yield Groups Name',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={30}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',
      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  return columns;
};

export const getTopSSP = () => {
  const columnHelper = createColumnHelper<YieldSspPerformance>();
  const columns: ColumnDef<YieldSspPerformance, any>[] = [];
  columns.push(
    columnHelper.accessor('sspName', {
      header: 'SSP Name',

      enableSorting: false,
    }),
    // columnHelper.accessor('shareOfTotalImpressions', {
    //   header: 'Share of Total Impressions',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    // }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),

    columnHelper.accessor('eCPM', {
      header: 'eCPM',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
    // columnHelper.accessor('shareOfTotalSpend', {
    //   header: 'Share of Total Spend',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    // }),
  );
  return columns;
};

export const getInventoryColumnsYield = () => {
  const columnHelper = createColumnHelper<YieldInventoryAdTagPerformance>();
  const columns: ColumnDef<YieldInventoryAdTagPerformance, any>[] = [];

  columns.push(
    columnHelper.accessor('adTag', {
      header: 'Ad Tag Name',

      enableSorting: false,
      cell: ({ getValue }) => toTitleCase(getValue()),
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',

      enableSorting: false,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',

      enableSorting: false,
    }),

    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  return columns;
};

export const getYieldListColumns = ({
  hasEditAccess,
  onStatusClick,
}: {
  hasEditAccess?: boolean;
  onStatusClick?: (row: any, status: string) => {};
}) => {
  const columnHelper = createColumnHelper<YieldGroupResource>();
  const columns: ColumnDef<YieldGroupResource, any>[] = [];
  const router = useRouter();
  columns.push(
    columnHelper.accessor('name', {
      header: 'Yield Group Name',
      enableSorting: true,
      cell: ({ row }) => (
        <LabelToolTip
          label={row.original.name as string}
          trimLength={20}
          url={`${ROUTES.YIELD.DETAILS}/${row.original.id}`}
        />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'YG.ID',
      enableSorting: true,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: ({ getValue }) => <StatusChip label={getValue()} />,
    }),
    columnHelper.accessor('bidType', {
      header: 'Type',
      enableSorting: false,
    }),
    columnHelper.accessor('adType', {
      header: 'Ad Type',
      enableSorting: false,
      cell: ({ getValue }) => toTitleCase(getValue()),
    }),
    columnHelper.accessor('linkedAdSlots', {
      header: 'Ad Tags',
      enableSorting: false,
      cell: ({ getValue }) => <TableMoreItem options={getValue() ?? []} dataKey="name" />,
    }),
    columnHelper.display({
      id: 'targeting',
      header: 'Targeting',
      enableSorting: false,
      cell: ({ row }) => {
        const hasTargeting =
          row.original.keywords?.length ||
          row.original.pageCategoryMapping?.length ||
          row.original.cohortMapping?.length;

        return <StatusChip label={hasTargeting ? 'Enabled' : 'Disabled'} />;
      },
    }),
    columnHelper.accessor('linkedSSPs', {
      header: 'Linked SSPs',
      enableSorting: false,
      cell: ({ getValue }) => <TableMoreItem options={getValue() ?? []} dataKey="type" />,
    }),
  );
  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: ({ row: { original: row } }) => (
          <MoreMenu
            options={[
              {
                label: 'Edit ',
                onClick: () => {
                  router.push(`${ROUTES.YIELD.EDIT}/${row.id}`);
                },
              },
              {
                label: `${row.status === YieldGroupStatusType.Active ? 'Disable ' : 'Enable '}`,
                apply: () => (
                  <Typography
                    color={
                      row.status === YieldGroupStatusType.Active ? carterColors['red-700'] : carterColors['green-700']
                    }
                  >
                    {row.status === YieldGroupStatusType.Active ? 'Disable ' : 'Enable '}
                  </Typography>
                ),
                onClick: () => {
                  if (onStatusClick) {
                    onStatusClick(
                      row,
                      row.status === YieldGroupStatusType.Active
                        ? YieldGroupStatusType.Inactive
                        : YieldGroupStatusType.Active,
                    );
                  }
                },
              },
            ]}
          />
        ),
      }),
    );
  }
  return columns;
};

type TGetYieldAdTagOptions = {
  hasFullAccess?: boolean;
  handleUnlinkClick: (row: YieldGroupAdTagsResponse) => void;
};

export const getYieldIdAdTagsColumns = (options: TGetYieldAdTagOptions) => {
  const { hasFullAccess, handleUnlinkClick } = options;
  const columnHelper = createColumnHelper<YieldGroupAdTagsResponse>();
  const columns: ColumnDef<YieldGroupAdTagsResponse, any>[] = [];

  columns.push(
    columnHelper.accessor('id', {
      header: 'ID',
      enableSorting: false,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('adTag', {
      header: 'Name',
      enableSorting: false,
    }),
    columnHelper.accessor('isLinked', {
      header: 'Status',
      cell: info => (
        <StatusChip label={info.getValue() ? YieldGroupStatusType.Active : YieldGroupStatusType.Inactive} />
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'CPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalRequests', {
      header: 'Ad Requested',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('totalResponses', {
      header: 'Ad Returned',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
  );
  if (hasFullAccess) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        cell: ({ row: { original } }) => {
          const options: Array<MenuItemProps> = [];
          if (original.isLinked) {
            options.push({
              label: 'Unlink Ad Tag',
              apply: label => <Typography color={carterColors['red-500']}>{label}</Typography>,
              onClick: () => handleUnlinkClick(original),
            });
          }
          return <MoreMenu options={options} fallback="--" />;
        },
      }),
    );
  }
  return columns;
};

export const getPerformanceCards = (
  performance?: YieldGroupPerformanceByIdQuery['yieldGroupPerformanceById'],
  config: Partial<{ isLoading: boolean }> = {
    isLoading: false,
  },
  ImageComponent?: React.ComponentType<{ src: any; alt: string; className?: string }>,
  className?: any,
) => {
  const { isLoading } = config;
  const cards: {
    key: keyof typeof PerformanceTitle;
    title: string;
    value: string;
    growthPercentage: number;
    icon: React.ReactNode;
  }[] = [];

  const ImageElement =
    ImageComponent ||
    (({ src, alt, className }: { src: any; alt: string; className?: string }) => (
      <img src={src} alt={alt} className={className} />
    ));
  if (isLoading) {
    return new Array(6).fill('skeleton').map((item, index) => ({ key: `${item}_${index}` as any, title: item }));
  }
  cards.push({
    key: 'eCPM',
    title: PerformanceTitle.eCPM,
    value: numericHelper(performance?.eCPM?.currentTotalValue ?? '', {
      defaultValue: `${performance?.eCPM?.currentTotalValue ?? ''}`,
      append: '$',
    }),
    growthPercentage: performance?.eCPM?.trend ?? 0,
    icon: <ImageElement src={DollarPositive} alt="dlr_ps" className={className} />,
  });
  cards.push({
    key: 'overallAdSpend',
    title: PerformanceTitle.overallAdSpend,
    value: numericHelper(performance?.overallAdSpend?.currentTotalValue ?? '', {
      defaultValue: `${performance?.overallAdSpend?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.overallAdSpend?.trend ?? 0,
    icon: <ImageElement src={WalletNegative} alt="wallet_negative" className={className} />,
  });
  cards.push({
    key: 'totalImpressions',
    title: PerformanceTitle.totalImpressions,
    value: numericHelper(performance?.totalImpressions?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalImpressions?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.totalImpressions?.trend ?? 0,
    icon: <ImageElement src={EyeWarning} alt="eye_warning" className={className} />,
  });

  cards.push({
    key: 'totalClicks',
    title: PerformanceTitle.totalClicks,
    value: numericHelper(performance?.totalClicks?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalClicks?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.totalClicks?.trend ?? 0,
    icon: <ImageElement src={ArrowPositive} alt="arrow_positive" className={className} />,
  });
  cards.push({
    key: 'ctr',
    title: PerformanceTitle.ctr,
    value: numericHelper(performance?.ctr?.currentTotalValue ?? '', {
      defaultValue: `${performance?.ctr?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.ctr?.trend ?? 0,
    icon: <ImageElement src={ArrowWarning} alt="arrow_warning" className={className} />,
  });

  return cards;
};

export const CustomizedAxisTick = (props: CustomizedLabelProps) => {
  const { x, y, payload } = props;
  return (
    <text x={x - 15} y={y + 4} dy={16} textAnchor="middle" fill="#666">
      {DateTimeParser(payload.value).format(DATE_FORMAT.MMM_DD)}
    </text>
  );
};
