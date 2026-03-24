import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CrossPlatformRevenueResponse, WeeklyTrend } from 'types';
import { chartPlotter, toTitle } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import { formatNumber, numericHelper } from '@/common/helpers';
import { CommonPieNoData } from '@/common/chart.helper';
import styles from '../styles/social-dashboard.module.scss';

interface CustomizedLabelProps {
  x: number;
  y: number;
  fill: string;
  midAngle?: number;
  innerRadius: number;
  outerRadius: number;
  name: string;
  value: number;
}
type CrossPlatformRevenueProps = {
  props: (Omit<CrossPlatformRevenueResponse, '__typename'> | null | undefined) | null | undefined;
};
const CustomizedLabel = (props: CustomizedLabelProps) => {
  const { x, y, fill, midAngle, innerRadius, outerRadius, name, value } = props;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.1;
  const cx = x + radius * Math.cos((-(midAngle ?? 0) * Math.PI) / 180);
  const cy = y + radius * Math.sin((-(midAngle ?? 0) * Math.PI) / 180);

  return (
    <text x={cx} y={cy} fill={fill} textAnchor={x < cx ? 'start' : 'end'} dominantBaseline="central">
      {`${name}: ${numericHelper(value, { trimTo: 5, shorten: true, forceTrim: true })}`}
    </text>
  );
};

const ChannelRevenueComponent = ({ props }: CrossPlatformRevenueProps) => {
  const revenueDistribution = props?.channelRevenue?.summary || [];
  const weeklyRevenue = (props?.channelRevenue?.weeklyTrend as WeeklyTrend[]) || [];
  const chartData = weeklyRevenue?.map(item => ({
    name: item.name,
    ...item.channels,
  }));
  const keys = chartData.length > 0 ? Object.keys(chartData?.[0]).filter(key => key !== 'name') : [];
  const { data: revenueDistributionData, total: revenueDistributionTotal } = chartPlotter(
    revenueDistribution,
    'weight',
  );
  const colors = [
    '#1877F2', // blue
    '#4CAF50', // green
    '#6001D2', // purple
    '#F59F0B', // orange
  ];

  return (
    <div className={styles.section_wrap}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Revenue generated from each channel
        </Typography>
      </div>
      <div className={styles.chart_container}>
        <div className={styles.left_section}>
          <Typography variant="body-large-medium" color={carterColors['text-700']}>
            Revenue Distribution (%)
          </Typography>
          <ResponsiveContainer width="100%" height={273}>
            <PieChart>
              {revenueDistributionTotal === 0 ? (
                CommonPieNoData({ styleClass: styles.text_wrap })
              ) : (
                <Pie
                  cx="50%"
                  cy="50%"
                  data={revenueDistributionData}
                  label={CustomizedLabel}
                  labelLine
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {revenueDistributionData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
              )}
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className={styles.right_section}>
          <Typography variant="body-large-medium" color={carterColors['text-700']}>
            Weekly Revenue Trend
          </Typography>
          <ResponsiveContainer width="100%" height={273}>
            {chartData.length === 0 ? (
              <div className={styles.no_data}>
                <Typography>No Data Found</Typography>
              </div>
            ) : (
              <BarChart data={chartData} margin={{ left: 20, right: 20, top: 40, bottom: 20 }}>
                <XAxis dataKey="name" />
                <YAxis
                  tickFormatter={(val: number, index: number) => {
                    if (index === 0) return '';
                    return numericHelper(val, { trimTo: 5, shorten: true, forceTrim: true });
                  }}
                />
                <Tooltip formatter={(value: any, name: string) => [formatNumber(value), toTitle(name)]} />
                <Legend iconSize={20} iconType="square" formatter={value => toTitle(value)} />
                {keys.map((data, index) => (
                  <Bar key={index} dataKey={data} stackId="a" fill={colors[index]} />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ChannelRevenueComponent;
