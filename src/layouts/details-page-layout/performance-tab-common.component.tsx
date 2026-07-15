import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  EnumUnifiedInsightMetric,
  OffsiteAdSetInsightsQuery,
  OffsiteCampaignInsightsQuery,
  UnifiedCampaign,
} from 'types';
import { FetchResult } from '@apollo/client';
import { DateRangeFilter, NoDataPlaceholder, PriorityFilters, Typography, carterColors } from 'shyftlabs-dsl';
import { Area, AreaChart, Cell, Customized, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton } from '@mui/material';
import { PerformanceTabHelper } from '@/modules/social-campaign-details/helpers/performance-tab.helper';
import { DATE_FORMAT } from '@/common/constants';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedDashboardService from '@/services/unified-dashboard/unified-dashboard.service';
import UnifiedAdItemsService from '@/services/unified-ad-items/unified-ad-items.service';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { numericHelper, toTitleCase } from '@/common/helpers';
import { filterByWeight } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import DateTimeParser from '@/lib/date-time-parser';
import { CampaignFilters } from '@/modules/social-campaign-details/helpers/targeting-performance.helper';
import { useDSPChannelTitleResolver } from '@/common/hooks/dsp-channel-title.hook';
import { getPerformanceChannelChartColor } from '@/modules/social-campaign-details/helpers/performance-tab-channel-colors.helper';
import styles from './styles/performance-tab-common.module.scss';
import AcrossChannelTableComponent from './tabs/across-channel-table.component';

interface LinkedSocialPerformanceInterface {
  campaignAdItemID?: string;
  campaignAdItemStartDate?: string;
  campaignAdItem?: UnifiedCampaign;
  activeFlow: string;
}

const PerformanceTabCommonComponent: React.FC<LinkedSocialPerformanceInterface> = props => {
  const { campaignAdItemID, campaignAdItemStartDate, campaignAdItem, activeFlow } = props;
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const socialDashboardService = useMemo(() => new UnifiedDashboardService(), []);
  const unifiedAdItemService = useMemo(() => new UnifiedAdItemsService(), []);
  const [selectedMetric, setSelectedMetric] = useState(CampaignFilters[0].value);
  const { timeZone } = useAccount();
  const resolveChannelTitle = useDSPChannelTitleResolver();
  const dateService = useMemo(() => new DateService(), []);
  const last7Days = dateService.getDateRange('last_7_days', timeZone);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const [filterDates, setFilterDates] = useState({
    startDate: last7Days.startDate?.format(DATE_FORMAT.DEFAULT) ?? '',
    endDate: last7Days.endDate?.format(DATE_FORMAT.DEFAULT) ?? '',
  });
  const filterStartDate = filterDates.startDate;
  const filterEndDate = filterDates.endDate;
  const todayEndOfDay = useMemo(() => DateTimeParser().tz(timeZone).endOf('day'), [timeZone]);

  const {
    data: networkPerformanceData,
    isLoading: isLoadingPerformance,
    isValidating: isValidatingPerformance,
    error: performanceError,
  } = useSWR<FetchResult<OffsiteCampaignInsightsQuery> | OffsiteAdSetInsightsQuery['offsiteAdSetInsights']>(
    {
      key: 'social-campaign-insights-for-campaign-details',
      campaignAdItemID,
      filterStartDate,
      filterEndDate,
      activeFlow,
    },
    payload => {
      if (!payload.filterStartDate || !payload.filterEndDate) return undefined;
      if (payload.activeFlow === 'Campaign') {
        return socialCampaignService.getUnifiedCampaignInsights({
          campaignIds: payload.campaignAdItemID ? [payload.campaignAdItemID] : [],
          startDate: payload.filterStartDate,
          endDate: payload.filterEndDate,
          channelType: null,
        });
      }
      return unifiedAdItemService.getOffsiteAdSetInsights({
        adItemId: payload.campaignAdItemID ?? '',
        startDate: payload.filterStartDate,
        endDate: payload.filterEndDate,
      });
    },
  );
  if (performanceError) {
    return <div>Error loading performance data</div>;
  }
  const networkPerformance =
    activeFlow === 'Campaign' ? (networkPerformanceData as any)?.data?.offsiteCampaignInsights : networkPerformanceData;
  const performanceLoading = isLoadingPerformance || isValidatingPerformance;

  const performanceCards = PerformanceTabHelper.getPerformanceCards(networkPerformance, {
    isLoading: performanceLoading,
  });

  // Performance Trend
  const { data: performanceTrends } = useSWR(
    {
      key: 'performance-trend',
      campaignAdItemID,
      selectedMetric,
      filterStartDate,
      filterEndDate,
      activeFlow,
    },
    payload => {
      if (!payload.filterStartDate || !payload.filterEndDate) return undefined;
      const ids = payload.campaignAdItemID ? [payload.campaignAdItemID] : [];
      return socialCampaignService.getPerformanceTrendInsights({
        ...(payload.activeFlow === 'Campaign'
          ? { campaignIds: ids }
          : { adItemId: payload.campaignAdItemID ? payload.campaignAdItemID : '' }),
        startDate: payload.filterStartDate,
        endDate: payload.filterEndDate,
        channelType: null,
        metric: payload.selectedMetric as EnumUnifiedInsightMetric,
      });
    },
  );

  const performanceTrendData = performanceTrends?.data?.unifiedCampaignInsights?.insight || [];

  const getChannelName = (url: string) =>
    url
      ?.split('/')
      .pop()
      ?.replace(/\.[^.]+$/, '') ?? url;

  const parseLocalDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const toLocalISODate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  const diffDays = useMemo(() => {
    if (!filterStartDate || !filterEndDate) return 0;
    const start = parseLocalDate(filterStartDate);
    const end = parseLocalDate(filterEndDate);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }, [filterStartDate, filterEndDate]);

  const performanceChartData = useMemo(() => {
    if (!Array.isArray(performanceTrendData) || !filterStartDate || !filterEndDate) return [];

    const allDates = Array.from({ length: diffDays }, (_, i) => {
      const date = parseLocalDate(filterStartDate);
      date.setDate(date.getDate() + i);
      return toLocalISODate(date);
    });

    return allDates.map(isoDate => {
      const entry: Record<string, unknown> = { timestamp: isoDate };
      performanceTrendData.forEach((channel: any) => {
        const key = channel.channelName || getChannelName(channel.channel);
        const found = channel.currentPeriodValues?.find((v: any) => v.timestamp === isoDate);
        entry[key] = found?.value ?? 0;
      });
      return entry;
    });
  }, [performanceTrendData, filterStartDate, filterEndDate, diffDays]);

  const performanceChartLines = useMemo(() => {
    if (!Array.isArray(performanceTrendData)) return [];
    return performanceTrendData.map((channel: any) => {
      const name = getChannelName(channel.channel);
      return { dataKey: channel.channelName, color: getPerformanceChannelChartColor(name) };
    });
  }, [performanceTrendData]);

  const referenceAreas = useMemo(() => {
    if (!filterStartDate || !filterEndDate || diffDays <= 15) return [];
    const areas: { x1: string; x2: string; label: string; index: number }[] = [];
    const start = parseLocalDate(filterStartDate);

    if (diffDays <= 70) {
      // Calendar-week bands (Mon–Sun). First band may be a partial week if start is not Monday.
      const end = parseLocalDate(filterEndDate);
      const weekday = start.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
      const daysToNextMonday = weekday === 1 ? 0 : (8 - weekday) % 7;
      let cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      let idx = 0;

      if (daysToNextMonday > 0) {
        // Partial first week: filter start → the Sunday before next Monday
        const partialEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + daysToNextMonday - 1);
        const clampedEnd = partialEnd > end ? end : partialEnd;
        areas.push({ x1: toLocalISODate(cur), x2: toLocalISODate(clampedEnd), label: `Week ${idx + 1}`, index: idx++ });
        cur = new Date(start.getFullYear(), start.getMonth(), start.getDate() + daysToNextMonday);
      }

      while (cur <= end) {
        const weekEnd = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 6);
        const clampedEnd = weekEnd > end ? end : weekEnd;
        areas.push({ x1: toLocalISODate(cur), x2: toLocalISODate(clampedEnd), label: `Week ${idx + 1}`, index: idx++ });
        cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 7);
      }
    } else if (diffDays <= 365) {
      // Monthly bands
      const end = parseLocalDate(filterEndDate);
      let cur = new Date(start.getFullYear(), start.getMonth(), 1);
      let idx = 0;
      while (cur <= end) {
        const monthEnd = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
        const clampedStart = cur < start ? start : cur;
        const clampedEnd = monthEnd > end ? end : monthEnd;
        areas.push({
          x1: toLocalISODate(clampedStart),
          x2: toLocalISODate(clampedEnd),
          label: cur.toLocaleDateString('en-GB', { month: 'short' }),
          index: idx++,
        });
        cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      }
    } else {
      // Yearly bands
      const end = parseLocalDate(filterEndDate);
      let curYear = start.getFullYear();
      let idx = 0;
      while (curYear <= end.getFullYear()) {
        const yearStart = new Date(curYear, 0, 1);
        const yearEnd = new Date(curYear, 11, 31);
        const clampedStart = yearStart < start ? start : yearStart;
        const clampedEnd = yearEnd > end ? end : yearEnd;
        areas.push({
          x1: toLocalISODate(clampedStart),
          x2: toLocalISODate(clampedEnd),
          label: String(curYear),
          index: idx++,
        });
        curYear++;
      }
    }
    return areas;
  }, [filterStartDate, filterEndDate, diffDays]);

  // Revenue Generated by Channel
  const { data: revenueDistributionPerformance } = useSWR(
    { key: 'social-revenue-distribution', campaignAdItemID, filterStartDate, filterEndDate, activeFlow },
    payload => {
      if (!payload.campaignAdItemID || !payload.filterStartDate || !payload.filterEndDate) return undefined;
      const ids = [payload.campaignAdItemID];
      return socialDashboardService.RevenueGeneratedForEachChannel({
        ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.campaignAdItemID }),
        channelType: null,
        startDate: payload.filterStartDate,
        endDate: payload.filterEndDate,
      });
    },
  );

  const revenueDistribution = revenueDistributionPerformance?.channelRevenue?.summary || [];

  const { data: revenueDistributionData, total: revenueDistributionTotal } = filterByWeight(
    revenueDistribution,
    'totalRevenue',
  );

  // Spend Distribution
  const { data: spendDistributionPerformance } = useSWR(
    { key: 'social-spend-distribution', campaignAdItemID, filterStartDate, filterEndDate, activeFlow },
    payload => {
      if (!payload.campaignAdItemID || !payload.filterStartDate || !payload.filterEndDate) return undefined;
      const ids = [payload.campaignAdItemID];
      return socialDashboardService.SpendGeneratedForEachChannel({
        ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.campaignAdItemID }),
        channelType: null,
        startDate: payload.filterStartDate,
        endDate: payload.filterEndDate,
      });
    },
  );

  const spendDistribution = spendDistributionPerformance?.channelSpend?.summary || [];
  const { data: spendDistributionData, total: spendDistributionTotal } = filterByWeight(
    spendDistribution,
    'totalSpend',
  );

  return (
    <div className={styles.performance_tab_container}>
      <div className={styles.heading_container}>
        <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
          Overall Performance
        </Typography>
        <DateRangeFilter
          label="Show data for"
          initialPreset="last_7_days"
          inceptionDate={
            campaignAdItemStartDate ?? campaignAdItem?.createdAt ?? last30Days.startDate?.format(DATE_FORMAT.DEFAULT)
          }
          timezone={timeZone}
          maxDate={todayEndOfDay?.format(DATE_FORMAT.DEFAULT)}
          onChange={({ startDate, endDate }) => {
            setFilterDates({
              startDate: startDate ? startDate : '',
              endDate: endDate ? endDate : '',
            });
          }}
        />
      </div>
      <div className={styles.matrix_container}>
        {performanceCards.map(item => (
          <>
            {item.title === 'skeleton' ? (
              <div className={styles.card_container}>
                <Skeleton width="100%" height={80} animation="wave" variant="rectangular" />
              </div>
            ) : (
              <div className={styles.card_container}>
                <Typography variant="caption-bold" color={carterColors['text-900']}>
                  {item.title}
                </Typography>
                <div className={styles.stats_container}>
                  <NumericHelper
                    className={styles.value_container}
                    value={Number(item?.originalValue)}
                    showTooltip
                    mode={item.mode as 'currency' | 'percentage' | 'none'}
                  />
                  <div className={styles.trend_container}>
                    <Typography variant="caption-bold" color={carterColors['green-500']}>
                      {item?.growthPercentage.toFixed(0)}%
                    </Typography>
                  </div>
                </div>
              </div>
            )}
          </>
        ))}
      </div>
      <div className={styles.performance_container}>
        <div className={styles.performance_heading_container}>
          <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
            Performance Trend
          </Typography>
          <div className={styles.filter_wrapper}>
            <PriorityFilters
              key={`filter-by-${selectedMetric}`}
              hideIcon
              hideClear
              mode="single"
              placeholder={'Filter By'}
              initialValue={CampaignFilters.find(f => f.value === selectedMetric) || CampaignFilters[0]}
              options={CampaignFilters}
              onChange={value => setSelectedMetric(value?.value ?? CampaignFilters[0].value)}
              testId="campaign-status-filter-button"
            />
          </div>
        </div>
        {performanceChartData.length > 0 && performanceChartLines.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart
              data={performanceChartData}
              margin={{ top: 5, right: 30, bottom: referenceAreas.length > 0 ? 35 : 5, left: 5 }}
            >
              <defs>
                {performanceChartLines.map(line => (
                  <linearGradient
                    key={line.dataKey}
                    id={`grad-${line.dataKey.replace(/[^a-zA-Z0-9]/g, '_')}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={line.color} stopOpacity={1} />
                    <stop offset="95%" stopColor={line.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              {/* <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#E6ECEF" strokeWidth={1} /> */}
              <XAxis
                dataKey="timestamp"
                tickMargin={8}
                tick={{ fontSize: '12px', fontWeight: 400, fill: '#486570', dy: 4 }}
                interval={0}
                tickLine={false}
                axisLine={false}
                tickFormatter={(iso: string) => {
                  if (diffDays > 15) return '';
                  const d = parseLocalDate(iso);
                  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
                }}
              />
              <YAxis
                tickMargin={12}
                strokeWidth={0}
                tick={{ fontSize: '12px', fontWeight: 400, fill: '#486570', dy: 4 }}
                tickFormatter={(val: number) => numericHelper(val, { trimTo: 5, shorten: true, forceTrim: true })}
              />
              <Tooltip
                labelFormatter={(iso: string) =>
                  parseLocalDate(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                }
                formatter={(value: number, name: string) => [
                  value === 0 || value == null
                    ? '0'
                    : numericHelper(value, { trimTo: 2, shorten: true, forceTrim: false }),
                  name,
                ]}
              />
              {referenceAreas.length > 0 && (
                <Customized
                  component={({ xAxisMap, offset }: any) => {
                    const xScale = xAxisMap?.[0]?.scale;
                    if (!xScale) return null;
                    const yLine = (offset?.top ?? 0) + (offset?.height ?? 0) + 22;
                    const yLabel = yLine + 13;
                    return (
                      <g>
                        {referenceAreas.map(area => {
                          const x1 = xScale(area.x1);
                          const x2 = xScale(area.x2);
                          if (x1 == null || x2 == null) return null;
                          const cx = (x1 + x2) / 2;
                          return (
                            <g key={area.label}>
                              <line x1={x1} x2={x2} y1={yLine} y2={yLine} stroke="#486570" strokeWidth={1.5} />
                              <line x1={x1} x2={x1} y1={yLine - 3} y2={yLine + 3} stroke="#486570" strokeWidth={1.5} />
                              <line x1={x2} x2={x2} y1={yLine - 3} y2={yLine + 3} stroke="#486570" strokeWidth={1.5} />
                              <text x={cx} y={yLabel} textAnchor="middle" fontSize={12} fontWeight={400} fill="#486570">
                                {area.label}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    );
                  }}
                />
              )}
              {performanceChartLines.map(line => (
                <Area
                  key={line.dataKey}
                  type="monotone"
                  dataKey={line.dataKey}
                  stroke={line.color}
                  strokeWidth={2}
                  fill={`url(#grad-${line.dataKey.replace(/[^a-zA-Z0-9]/g, '_')})`}
                  dot={{ r: 3, fill: '#ffffff', stroke: line.color, strokeWidth: 1.5 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className={styles.no_data}>
            <NoDataPlaceholder description="No data available to display this chart" />
          </div>
        )}
        <div className={styles.performance_legend_container}>
          {performanceChartLines.map((line, index) => (
            <div className={styles.performance_legend_section} key={index}>
              <div className={styles.performance_legend_dot} style={{ background: line.color }} />
              <Typography variant="caption-bold" color={carterColors['text-600']}>
                {line.dataKey}
              </Typography>
            </div>
          ))}
        </div>
      </div>
      <div className={styles.section_container}>
        <div className={styles.revenue_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-medium" color={carterColors['text-900']}>
              Revenue Generated by Channel
            </Typography>
          </div>
          {revenueDistributionTotal > 0 ? (
            <div className={styles.revenue_content_wrapper}>
              <ResponsiveContainer width="60%" height={300}>
                <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                  <Pie
                    data={revenueDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={120}
                    dataKey="value"
                  >
                    {revenueDistributionData.map((item, index) => (
                      <Cell key={`cell-${index}`} fill={getPerformanceChannelChartColor(item.name)} />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(_value, name, item) => [`${item.payload.value}%`, resolveChannelTitle(String(name))]}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className={styles.channel_cards_grid}>
                {revenueDistributionData.map((item, index) => (
                  <div key={index} className={styles.channel_card}>
                    <div className={styles.channel_card_left}>
                      <div
                        className={styles.channel_dot}
                        style={{
                          backgroundColor: getPerformanceChannelChartColor(item.name),
                        }}
                      />
                      <Typography variant="caption-bold" color={carterColors['text-600']}>
                        {resolveChannelTitle(item?.name || '') ?? toTitleCase(item?.name || '')}
                      </Typography>
                    </div>
                    <Typography variant="caption-bold" color={carterColors['text-900']}>
                      <NumericHelper value={item?.totalRevenue} showTooltip mode="none" />
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.no_data}>
              <NoDataPlaceholder description="No data available to display this chart" />
            </div>
          )}
        </div>
        <div className={styles.channel_metrics_section}>
          <div className={styles.header_container}>
            <Typography variant="body-large-medium" color={carterColors['text-900']}>
              Spend Distribution
            </Typography>
          </div>

          {spendDistributionTotal !== 0 ? (
            <div className={styles.revenue_content_wrapper}>
              <ResponsiveContainer width="60%" height={300}>
                <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                  <Pie
                    data={spendDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={120}
                    dataKey="value"
                  >
                    {spendDistributionData.map((item, index) => (
                      <Cell key={`cell-${index}`} fill={getPerformanceChannelChartColor(item.name)} />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(_value, name, item) => [
                      `${item.payload.value.toFixed(0)}%`,
                      resolveChannelTitle(String(name)),
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className={styles.channel_cards_grid}>
                {spendDistributionData.map((item, index) => (
                  <div key={index} className={styles.channel_card}>
                    <div className={styles.channel_card_left}>
                      <div
                        className={styles.channel_dot}
                        style={{
                          backgroundColor: getPerformanceChannelChartColor(item.name),
                        }}
                      />
                      <Typography variant="caption-bold" color={carterColors['text-600']}>
                        {resolveChannelTitle(item?.name || '') ?? toTitleCase(item?.name || '')}
                      </Typography>
                    </div>
                    <Typography variant="caption-bold" color={carterColors['text-900']}>
                      <NumericHelper value={item?.totalSpend ?? 0} showTooltip mode="none" />
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.no_data}>
              <NoDataPlaceholder description="No data available to display this chart" />
            </div>
          )}
        </div>
      </div>
      <AcrossChannelTableComponent
        campaignAdItemID={campaignAdItemID ?? ''}
        filterStartDate={filterStartDate}
        filterEndDate={filterEndDate}
        activeFlow={activeFlow}
      />
    </div>
  );
};

export default PerformanceTabCommonComponent;
