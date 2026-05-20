/* eslint-disable react/no-unstable-nested-components */
import React, { useMemo } from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber, formatNumberWithSuffix } from '@/common/helpers';
import { SocialCompProps } from '../../helpers/social';
import styles from './offsite-ad-revenue-spend.module.scss';

interface OffsiteAdRevenueSpendProps extends SocialCompProps {
  networkPerformance: any;
}

export const OffsiteAdRevenueSpendComponent = ({ networkPerformance }: OffsiteAdRevenueSpendProps) => {
  const colors = {
    revenue: '#5E88FE', // Dark blue for revenue
    spend: '#DFE7FF', // Light blue for spend
  };

  // Build stacked chart data (values in thousands)
  const chartData = useMemo(() => {
    if (
      !networkPerformance?.offsiteCampaignInsights?.adRevenue?.currentPeriodValues ||
      !networkPerformance?.offsiteCampaignInsights?.overallAdSpend?.currentPeriodValues
    ) {
      return [];
    }

    const revenueData = networkPerformance.offsiteCampaignInsights.adRevenue.currentPeriodValues;
    const spendData = networkPerformance.offsiteCampaignInsights.overallAdSpend.currentPeriodValues;

    const dateMap = new Map<string, { name: string; revenue: number; spend: number }>();

    // Aggregate revenue values
    revenueData.forEach((item: any) => {
      const date = new Date(item.timestamp);
      const key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (!dateMap.has(key)) {
        dateMap.set(key, { name: key, revenue: 0, spend: 0 });
      }
      dateMap.get(key)!.revenue += item.value;
    });

    // Aggregate spend values
    spendData.forEach((item: any) => {
      const date = new Date(item.timestamp);
      const key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (!dateMap.has(key)) {
        dateMap.set(key, { name: key, revenue: 0, spend: 0 });
      }
      dateMap.get(key)!.spend += item.value;
    });

    return Array.from(dateMap.values())
      .sort((a, b) => {
        const da = new Date(a.name);
        const db = new Date(b.name);
        return da.getTime() - db.getTime();
      })
      .map(item => ({
        ...item,
        revenue: item.revenue,
        spend: item.spend,
      }));
  }, [networkPerformance]);

  // Custom tooltip to show formatted values
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload?.length) {
      return (
        <div className={styles.custom_tooltip}>
          <div className={styles.tooltip_header}>
            <span className={styles.date_label}>{label}</span>
          </div>
          {payload.map((entry: any, idx: number) => (
            <div key={idx} className={styles.tooltip_metric}>
              <div className={styles.color_indicator} style={{ backgroundColor: entry.color }} />
              <span>
                {entry.name}: ${formatNumber(entry.value)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Revenue &amp; Spend
        </Typography>
        <div className={styles.legend_container}>
          <div className={styles.legend_item}>
            <div className={styles.legend_color} style={{ backgroundColor: colors.revenue }} />
            <span>Revenue</span>
          </div>
          <div className={styles.legend_item}>
            <div className={styles.legend_color} style={{ backgroundColor: colors.spend }} />
            <span>Spend</span>
          </div>
        </div>
      </div>
      <div className={styles.chart_container}>
        <ResponsiveContainer width="100%" height={273}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 10 }} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#666' }} axisLine={{ stroke: '#ddd' }} />
            <YAxis
              tick={{ fontSize: 12, fill: '#666' }}
              axisLine={{ stroke: '#ddd' }}
              tickFormatter={(v: number) => `$${formatNumberWithSuffix(v)}`}
              domain={[0, 'dataMax']}
            />
            <Tooltip cursor={false} content={<CustomTooltip />} />

            {/* Revenue segment (top) */}
            <Bar
              dataKey="revenue"
              stackId="total"
              fill={colors.revenue}
              barSize={30}
              radius={[0, 0, 0, 0]}
              name="Revenue"
              isAnimationActive={false}
            />

            {/* Spend segment (bottom) */}
            <Bar
              dataKey="spend"
              stackId="total"
              fill={colors.spend}
              barSize={30}
              radius={[10, 10, 0, 0]}
              name="Spend"
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
