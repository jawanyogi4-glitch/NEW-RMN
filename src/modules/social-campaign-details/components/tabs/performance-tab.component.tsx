import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ChannelCode, ChannelSummary } from 'types';
import { PriorityFilters, Typography, carterColors } from 'shyftlabs-dsl';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PerformanceTabHelper } from '@/modules/social-campaign-details/helpers/performance-tab.helper';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import { DATE_FORMAT } from '@/common/constants';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedDashboardService from '@/services/unified-dashboard/unified-dashboard.service';
import PerformanceTabCommonComponent from '@/layouts/details-page-layout/performance-tab-common.component';
// import TargetingPerformanceTabCommonComponent from '@/layouts/details-page-layout/targeting-performance-tab-common.component';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import { chartPlotter } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
// import MapViewHelper from '@/common/helpers/map-view/map-view-helper';
import styles from '../../styles/performance-tab-metrics.module.scss';

interface LinkedSocialPerformanceInterface {
  campaignId?: string;
  socialCampaignId?: string;
  filteringDSPChannelCode?: ChannelCode;
}

const colors = [
  '#FF6B9D', // pink - Instagram
  '#FFB84D', // orange - Snapchat
  '#6B9FFF', // blue - Meta
  '#90D26D', // green - Google
];

const getColor = (index: number): string => {
  return colors[index % colors.length];
};

const CustomXAxisTick = (props: any) => {
  const { x, y, payload, channelLogos } = props;
  const channelCode = payload.value;
  const logoUrl = channelLogos[channelCode];

  return (
    <g transform={`translate(${x},${y})`}>
      {logoUrl ? (
        <image x={-20} y={10} width={40} height={40} xlinkHref={logoUrl} style={{ borderRadius: '50%' }} />
      ) : (
        <text x={0} y={0} dy={16} textAnchor="middle" fill="#666" fontSize={12} fontWeight="500">
          {channelCode}
        </text>
      )}
    </g>
  );
};

const PerformanceTabComponent: React.FC<LinkedSocialPerformanceInterface> = props => {
  const { campaignId, socialCampaignId, filteringDSPChannelCode } = props;
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const socialDashboardService = useMemo(() => new UnifiedDashboardService(), []);
  const { channels } = useSocialChannels();
  const [selectedMetric, setSelectedMetric] = useState('CTR');
  const { timeZone } = useAccount();
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const colorsGrid = [
    'linear-gradient(90deg, rgba(255, 255, 255, 0.50) 0%, rgba(244, 162, 97, 0.00) 100%), #F4A261',
    'linear-gradient(90deg, rgba(255, 255, 255, 0.50) 0%, rgba(99, 197, 181, 0.00) 100%), #63C5B5',
    'linear-gradient(90deg, rgba(255, 255, 255, 0.50) 0%, rgba(233, 139, 139, 0.00) 100%), #E98B8B',
    'linear-gradient(90deg, rgba(255, 255, 255, 0.80) 0%, rgba(253, 221, 117, 0.00) 100%), #FDDD75',
  ];

  const channelLogos = useMemo(() => {
    if (!channels.length) return {};

    const logoMapping: Record<string, string> = {};

    channels.forEach(channel => {
      if (channel?.channelCode && channel?.logoUrl) {
        logoMapping[channel.channelCode] = channel.logoUrl;
      }
    });

    return logoMapping;
  }, [channels]);

  const { data: crossPlatformRevenuePerformance } = useSWR(
    { key: 'social-campaign-cross-platform', campaignId },
    payload =>
      payload.campaignId
        ? socialDashboardService.RevenueGeneratedForEachChannel({
            campaignIds: [payload.campaignId],
            startDate: last30Days.startDate?.format(DATE_FORMAT.DEFAULT),
            endDate: last30Days.endDate?.format(DATE_FORMAT.DEFAULT),
          })
        : undefined,
  );

  const revenueDistribution = crossPlatformRevenuePerformance?.channelRevenue?.summary || [];

  const { data: crossPlatformChannelPerformance } = useSWR(
    { key: 'social-campaign-cross-channel', campaignId },
    payload =>
      payload.campaignId
        ? socialDashboardService.CrossPlatformChannelPerformance({
            campaignIds: [payload.campaignId],
            startDate: last30Days.startDate?.format(DATE_FORMAT.DEFAULT),
            endDate: last30Days.endDate?.format(DATE_FORMAT.DEFAULT),
          })
        : undefined,
  );

  const metricFilters = [
    { label: 'CTR', value: 'CTR' },
    { label: 'ROAS', value: 'ROAS' },
    { label: 'Clicks', value: 'CLICKS' },
    { label: 'Impressions', value: 'IMPRESSIONS' },
    { label: 'Spend', value: 'SPEND' },
    { label: 'Revenue', value: 'REVENUE' },
  ];

  const selectedMetricFilter = useMemo(() => metricFilters.find(f => f.value === selectedMetric), [selectedMetric]);

  const platformPerformanceData = useMemo(() => {
    if (!crossPlatformChannelPerformance) return [];

    const selectedMetricData = crossPlatformChannelPerformance.find(item => item && item.name === selectedMetric);

    if (!selectedMetricData) return [];

    return Object.entries(selectedMetricData.metrics || {}).map(([channel, value]) => ({
      name: channel,
      value: value || 0,
    }));
  }, [crossPlatformChannelPerformance, selectedMetric]);

  const { data: targetingPerformance } = useSWR(
    { key: 'campaign-targeting-performance', socialCampaignId },
    payload => {
      if (payload.socialCampaignId) {
        return socialCampaignService.getOffsiteCampaignTargetingPerformance({
          campaignIds: payload.socialCampaignId ? [payload.socialCampaignId] : [],
          startDate: last30Days.startDate?.format(DATE_FORMAT.DEFAULT),
          endDate: last30Days.endDate?.format(DATE_FORMAT.DEFAULT),
          channelType: filteringDSPChannelCode || null,
        });
      }
    },
  );

  const {
    data: networkPerformanceData,
    isLoading: isLoadingPerformance,
    isValidating: isValidatingPerformance,
    error: performanceError,
  } = useSWR({ key: 'social-campaign-insights-for-campaign-details', campaignId, filteringDSPChannelCode }, payload => {
    return socialCampaignService.getUnifiedCampaignInsights({
      campaignIds: payload.campaignId ? [payload.campaignId] : [],
      startDate: last30Days.startDate?.format(DATE_FORMAT.DEFAULT),
      endDate: last30Days.endDate?.format(DATE_FORMAT.DEFAULT),
      channelType: filteringDSPChannelCode || null,
    });
  });
  if (performanceError) {
    return <div>Error loading performance data</div>;
  }
  const networkPerformance = networkPerformanceData?.data?.offsiteCampaignInsights;
  const performanceLoading = isLoadingPerformance || isValidatingPerformance;

  const performanceCards = PerformanceTabHelper.getPerformanceCards(networkPerformance, {
    isLoading: performanceLoading,
  });
  const {
    data: revenueDistributionData,
    total: revenueDistributionTotal,
  }: {
    data: Array<{ name: string; value: number; totalRevenue?: number }>;
    total: number;
  } = chartPlotter(
    revenueDistribution.filter((item): item is ChannelSummary => !!item).filter(item => (item.weight ?? 0) > 0),
    'weight',
    '',
    'totalRevenue',
  );
  const genders = targetingPerformance?.genders ? targetingPerformance?.genders : [];
  const { data: gendersData } = chartPlotter(genders, 'weight');
  const gendersTotal = genders.reduce((acc, item) => {
    const sum = acc + Number(item?.actualValue ?? 0);
    return sum;
  }, 0);
  const devices = targetingPerformance?.devices ? targetingPerformance?.devices : [];
  const { data: devicesData, total: devicesTotal } = chartPlotter(devices, 'weight');
  const os: any[] = [];
  const { data: osData, total: osTotal } = chartPlotter(os, 'weight');
  const keywords: any[] = []; // need to change to keywords
  const { data: keywordsData, total: keywordsTotal } = chartPlotter(keywords, 'weight');
  // const geoLocations = targetingPerformance?.geoLocations ? targetingPerformance?.geoLocations?.slice(0, 5) : [];
  // const geoLocationsProcessed = geoLocations?.map(item => ({
  //   ...item,
  //   name: [item?.geography?.city, item?.geography?.state, item?.geography?.country].filter(Boolean).join(', ') || '',
  // }));
  // const { data: geoLocationsData, total: geoLocationsTotal } = chartPlotter(geoLocationsProcessed || [], 'weight');

  const calculatedTotal = gendersData.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className={styles.performance_tab_container}>
      <PerformanceTabCommonComponent
        activeData={networkPerformance}
        performanceLoading={performanceLoading}
        performanceCards={performanceCards}
      />
      <div className={styles.section_container}>
        <div className={styles.revenue_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Revenue Generated by Channel
            </Typography>
          </div>
          {revenueDistributionTotal !== 0 ? (
            <div className={styles.revenue_content_wrapper}>
              <ResponsiveContainer width="60%" height={350}>
                <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                  <Pie
                    data={revenueDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={120}
                    dataKey="value"
                  >
                    {revenueDistributionData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={getColor(index)} />
                    ))}
                  </Pie>

                  <Tooltip formatter={(_value, _name, item) => `${item.payload.totalRevenue}`} />
                </PieChart>
              </ResponsiveContainer>

              <div className={styles.channel_cards_grid}>
                {revenueDistributionData.map((item, index) => (
                  <div key={index} className={styles.channel_card}>
                    <div className={styles.channel_card_left}>
                      <div
                        className={styles.channel_dot}
                        style={{
                          backgroundColor: getColor(index),
                        }}
                      />
                      <Typography variant="caption-bold" color={carterColors['text-600']}>
                        {item.name}
                      </Typography>
                    </div>
                    <Typography variant="caption-bold" color={carterColors['text-900']}>
                      <NumericHelper value={item.totalRevenue} showTooltip mode="none" />
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          )}
        </div>
        <div className={styles.channel_metrics_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Channel Metrics
            </Typography>
            <PriorityFilters
              key={selectedMetric}
              hideIcon
              mode="single"
              placeholder="Filter By"
              initialValue={selectedMetricFilter}
              options={metricFilters}
              onChange={value => setSelectedMetric(value?.value ?? '')}
              testId="channel-metrics-filter-button"
            />
          </div>

          <ResponsiveContainer width="100%" height={400}>
            {platformPerformanceData.length === 0 ? (
              <div className={styles.no_data}>
                <Typography>No Data Found</Typography>
              </div>
            ) : (
              <BarChart data={platformPerformanceData} margin={{ left: 15, right: 40, top: 20, bottom: 80 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={<CustomXAxisTick channelLogos={channelLogos} />}
                  interval={0}
                  axisLine={false}
                  tickLine={false}
                  height={80}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(val: number) => {
                    if (val === 0) return '0';
                    if (val >= 1000) {
                      return `${(val / 1000).toFixed(0)}K`;
                    }
                    return val.toString();
                  }}
                />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <Bar
                  dataKey="value"
                  fill="#7E9FFF"
                  radius={[8, 8, 0, 0]}
                  barSize={65}
                  fillOpacity={1}
                  minPointSize={1}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
      <div className={styles.section_container}>
        <div className={styles.gender_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Gender
            </Typography>
          </div>
          {gendersTotal !== 0 ? (
            <div className={styles.gender_os_content_wrapper}>
              <div className={styles.total_info_wrapper}>
                <div className={styles.total_info_container}>
                  <Typography variant="display-semibold" color={carterColors['text-900']}>
                    <NumericHelper value={gendersTotal} showTooltip mode="none" />
                  </Typography>
                </div>
                <Typography variant="body-medium" color={carterColors['text-500']}>
                  Total Impressions
                </Typography>
              </div>
              <div className={styles.bar_wrapper}>
                <div className={styles.bar_container}>
                  {gendersData.map((item, index) => {
                    const percentage = (item.value / calculatedTotal) * 100 || 0;
                    return (
                      <div
                        key={index}
                        className={styles.segment}
                        style={{
                          width: `${percentage}%`,
                          background: colorsGrid[index],
                        }}
                      >
                        <div className={styles.content}>
                          <div className={styles.label}>
                            <Typography variant="body-semibold" color={carterColors['text-900']}>
                              {item.value}%
                            </Typography>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className={styles.legend}>
                  {genders.map((item, index) => (
                    <div key={index} className={styles.legend_item}>
                      <div className={styles.legend_left}>
                        <div className={styles.legend_color} style={{ background: colorsGrid[index] }} />
                        <Typography variant="body-medium" color={carterColors['text-500']}>
                          {item?.name}
                        </Typography>
                      </div>

                      <Typography variant="body-semibold" color={carterColors['text-900']}>
                        <NumericHelper value={item?.actualValue} showTooltip mode="none" />
                      </Typography>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          )}
        </div>
        <div className={styles.os_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              OS
            </Typography>
          </div>
          {osTotal !== 0 ? (
            <div className={styles.gender_os_content_wrapper}>
              <div className={styles.total_info_wrapper}>
                <div className={styles.total_info_container}>
                  <Typography variant="display-semibold" color={carterColors['text-900']}>
                    100K
                  </Typography>
                </div>
                <Typography variant="body-medium" color={carterColors['text-500']}>
                  Total Impressions
                </Typography>
              </div>
              <div className={styles.bar_wrapper}>
                <div className={styles.bar_container}>
                  {osData.map((item, index) => {
                    const percentage = (item.value / calculatedTotal) * 100 || 0;
                    return (
                      <div
                        key={index}
                        className={styles.segment}
                        style={{
                          width: `${percentage}%`,
                          background: colorsGrid[index],
                        }}
                      >
                        <div className={styles.content}>
                          <div className={styles.label}>
                            <Typography variant="body-semibold" color={carterColors['text-900']}>
                              {item.value}%
                            </Typography>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className={styles.legend}>
                  {gendersData.map((item, index) => (
                    <div key={index} className={styles.legend_item}>
                      <div className={styles.legend_left}>
                        <div className={styles.legend_color} style={{ background: colorsGrid[index] }} />
                        <Typography variant="body-medium" color={carterColors['text-500']}>
                          {item.name}
                        </Typography>
                      </div>
                      <Typography variant="body-semibold" color={carterColors['text-900']}>
                        {item.value}%
                      </Typography>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          )}
        </div>
      </div>
      <div className={styles.section_container}>
        <div className={styles.keywords_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Keywords
            </Typography>
          </div>
          <div className={styles.keyword_content_wrapper}>
            <div className={styles.subheading}>
              <Typography variant="body-semibold" color={carterColors['text-800']}>
                Top 5 Keywords
              </Typography>
              <Typography variant="body-semibold" color={carterColors['text-800']}>
                Share of impressions
              </Typography>
            </div>

            {keywordsTotal !== 0 ? (
              <div className={styles.progress_container}>
                {keywordsData.map((item, index) => (
                  <div key={index} className={styles.progress_wrapper}>
                    <div className={styles.title_wrapper}>
                      <Typography trimLength={27}>{item.name}</Typography>
                    </div>
                    <div className={styles.bar_wrapper}>
                      <div className={styles.bar_container} style={{ width: item.value }} />
                    </div>
                    <div className={styles.value_wrapper}>
                      <Typography>{`${item.value}`}</Typography>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.no_data}>
                <Typography>No Data Found</Typography>
              </div>
            )}
          </div>
        </div>
        <div className={styles.device_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Device Type
            </Typography>
          </div>
          {devicesTotal !== 0 ? (
            <div className={styles.revenue_content_wrapper}>
              <ResponsiveContainer width="60%" height={300}>
                <PieChart>
                  <Pie data={devicesData} cx="50%" cy="50%" innerRadius={50} outerRadius={120} dataKey="value">
                    {devicesData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={getColor(index)} />
                    ))}
                  </Pie>

                  <Tooltip formatter={(value: number) => `${value}%`} />
                </PieChart>
              </ResponsiveContainer>

              <div className={styles.channel_cards_grid}>
                {devicesData.map((item, index) => (
                  <div key={index} className={styles.channel_card}>
                    <div className={styles.channel_card_left}>
                      <div
                        className={styles.channel_dot}
                        style={{
                          backgroundColor: getColor(index),
                        }}
                      />
                      <Typography variant="caption-bold" color={carterColors['text-600']}>
                        {item.name}
                      </Typography>
                    </div>
                    <Typography variant="caption-bold" color={carterColors['text-900']}>
                      <NumericHelper value={item.value} showTooltip mode="none" />
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          )}
        </div>
      </div>
      {/* <div className={styles.sub_section}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Geo Locations
        </Typography>
        <MapViewHelper insights={geoLocations} />
      </div> */}
      {/* <TargetingPerformanceTabCommonComponent
        targetingPerformance={targetingPerformance as OffsiteTargetingPerformance}
        enableHeading
      /> */}
    </div>
  );
};

export default PerformanceTabComponent;
