import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toTitle } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import { formatNumber, numericHelper } from '@/common/helpers';
import styles from '../styles/social-dashboard.module.scss';
import { SocialChannelMetricsData } from '../helpers/social.data';

const CrossPlatformComponent = () => {
  const chartData = SocialChannelMetricsData;
  const keys = Object.keys(SocialChannelMetricsData);
  const colors = [
    '#2761D9', // blue
    '#0FA2E7', // green
    '#16A149', // purple
    '#F59F0B', // orange
  ];

  const getColor = (index: number): string => {
    return colors[index % colors.length];
  };

  return (
    <div className={styles.section_wrap}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Channel Metrics
        </Typography>
      </div>
      <div className={styles.chart_container}>
        <ResponsiveContainer width="100%" height={273}>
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
              <Bar key={index} dataKey={data} stackId="a" fill={getColor(index)} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default CrossPlatformComponent;
