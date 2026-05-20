import { ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { TopPerformingCampaignsQuery } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';

const SocialFilters = [
  { label: 'CTR', value: 'CTR' },
  { label: 'ROAS', value: 'ROAS' },
  { label: 'Clicks', value: 'CLICKS' },
  { label: 'Impressions', value: 'IMPRESSIONS' },
  { label: 'Spend', value: 'SPEND' },
  { label: 'Revenue', value: 'REVENUE' },
];

export const SocialHelpers = {
  filters: SocialFilters,
};

export const getOffsiteCampaignPerformanceChannelColumns = () => {
  const columnHelper = createColumnHelper<TopPerformingCampaignsQuery['topPerformingCampaigns']>();
  const columns: ColumnDef<TopPerformingCampaignsQuery['topPerformingCampaigns'], any>[] = [];
  columns.push(
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      cell: ({ getValue }) => <Typography trimLength={30}>{getValue()}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('channelLogoUrls', {
      header: 'Channels',
      cell: ({ getValue }) => {
        return (
          <div style={{ display: 'flex', justifyContent: 'left' }}>
            {getValue()?.map((channel: string) => (
              <img
                key={channel}
                src={channel}
                alt="channel"
                style={{ width: '30px', height: '30px', marginRight: '4px', borderRadius: '50%' }}
              />
            ))}
          </div>
        );
      },
      enableSorting: false,
    }),

    columnHelper.accessor('impressions', {
      header: 'Impressions',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
      enableSorting: false,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
      enableSorting: false,
    }),
    columnHelper.accessor('spend', {
      header: 'Spend',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip config={{ trimTo: 2 }} />,
      enableSorting: false,
    }),
    columnHelper.accessor('revenue', {
      header: 'Revenue',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip config={{ trimTo: 2 }} />,
      enableSorting: false,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
      enableSorting: false,
    }),
  );

  return columns;
};
