import React, { useState } from 'react';
import { CarterLineChart, Typography, carterColors } from 'shyftlabs-dsl';
import useDateParser from '@/common/hooks/data-parser.hook';
import { numericHelper } from '@/common/helpers';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../styles/social-dashboard.module.scss';

interface IChartConfig {
  key: string;
  value: {
    value: number;
    timestamp: string;
    __typename: string;
  }[];
}

const PerformanceOverviewComponent = ({ networkPerformance }: any) => {
  const [activeTab, setActiveTab] = useState<string>('volume');
  const { getParsedDate } = useDateParser();
  const tabs = [
    {
      name: 'Volume Metrics',
      key: 'volume',
    },
    {
      name: ' Efficiency Metrics',
      key: 'efficiency',
    },
  ];
  const chartData = networkPerformance?.data?.offsiteCampaignInsights;

  function mergeMetricsByTimestamp(data: IChartConfig[]) {
    const merged = {} as any;
    data.forEach(metric => {
      const key = metric.key;
      metric.value.forEach(({ timestamp, value }) => {
        const formattedTimestamp = getParsedDate(timestamp, DATE_FORMAT.DD_MMM_YYYY);

        if (!merged[formattedTimestamp]) {
          merged[formattedTimestamp] = { timestamp: formattedTimestamp };
        }

        merged[formattedTimestamp][key] = value;
      });
    });

    return Object.values(merged);
  }

  const volumeConfig = [
    {
      key: 'impressions',
      value: chartData?.['totalImpressions']?.currentPeriodValues ?? [],
    },
    {
      key: 'clicks',
      value: chartData?.['totalClicks']?.currentPeriodValues ?? [],
    },
  ];

  const efficiencyConfig = [
    {
      key: 'ctr',
      value: chartData?.['ctr']?.currentPeriodValues ?? [],
    },
    {
      key: 'cpc',
      value: chartData?.['cpc']?.currentPeriodValues ?? [],
    },
    {
      key: 'cpm',
      value: chartData?.['cpm']?.currentPeriodValues ?? [],
    },
  ];

  const volumeChartLines = [
    {
      dataKey: 'impressions',
      color: carterColors['light-blue'],
    },
    {
      dataKey: 'clicks',
      color: carterColors['purple-700'],
    },
  ];
  const efficiencyChartLines = [
    {
      dataKey: 'ctr',
      color: carterColors['light-blue'],
    },
    {
      dataKey: 'cpc',
      color: carterColors['orange-700'],
    },
    {
      dataKey: 'cpm',
      color: carterColors['purple-700'],
    },
  ];
  const performanceChart = mergeMetricsByTimestamp(activeTab === 'volume' ? volumeConfig : efficiencyConfig);

  return (
    <div className={styles.section_wrap}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Performance Overview
        </Typography>
      </div>
      <div className={styles.tab_bar}>
        {tabs.map(data => (
          <div
            key={data.key}
            className={`${styles.tab} ${activeTab === data.key && styles.active}`}
            onClick={() => setActiveTab(data.key)}
          >
            {data.name}
          </div>
        ))}
      </div>
      <div className={styles.chart_container}>
        <CarterLineChart
          data={performanceChart as any}
          lines={activeTab === 'volume' ? volumeChartLines : efficiencyChartLines}
          height={273}
          numericHelper={numericHelper}
        />
      </div>
    </div>
  );
};

export default PerformanceOverviewComponent;
