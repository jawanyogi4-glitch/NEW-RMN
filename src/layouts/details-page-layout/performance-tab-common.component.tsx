import { Skeleton } from '@mui/material';
import React, { useState } from 'react';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { PerformanceTabHelper } from '@/modules/social-campaign-details/helpers/performance-tab.helper';
import PerformanceCard from '@/modules/dashboard/components/common/performance-card.component';
import { numericHelper } from '@/common/helpers';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import styles from './styles/performance-tab-common.module.scss';

interface IPerformanceTabConfiguration {
  performanceLoading: boolean;
  activeData: any;
  performanceCards: {
    key: string;
    title: string;
  }[];
  conversionMetricCards?: {
    key: string;
    title: string;
  }[];
  engagementMetricCards?: {
    key: string;
    title: string;
  }[];
}

interface CustomizedLabelProps {
  x: number;
  y: number;
  payload: any;
}
const CustomizedAxisTick = (props: CustomizedLabelProps) => {
  const { x, y, payload } = props;
  return (
    <text x={x - 15} y={y + 4} dy={16} textAnchor="middle" fill="#666">
      {DateTimeParser(payload.value).format(DATE_FORMAT.MMM_DD)}
    </text>
  );
};
const PerformanceTabCommonComponent: React.FC<IPerformanceTabConfiguration> = ({
  performanceLoading,
  activeData,
  performanceCards,
  conversionMetricCards,
  engagementMetricCards,
}) => {
  const [activeNetworkFilter, setActiveNetworkFilter] = useState('totalImpressions');
  const [viewButton, setViewButton] = useState('total');
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Overall Performance
        </Typography>
      </div>
      <div className={styles.overall_performance}>
        <div className={styles.cards_container}>
          {performanceCards.map(({ key, ...item }) => (
            <PerformanceCard
              {...item}
              key={key}
              loading={performanceLoading}
              active={key === activeNetworkFilter}
              activeClass={key === activeNetworkFilter ? 'activeCard' : ''}
              onClick={() => setActiveNetworkFilter(key)}
            />
          ))}
        </div>
        {performanceLoading ? (
          <Skeleton variant="rectangular" animation="wave" height={273} />
        ) : (activeData as any)?.[activeNetworkFilter]?.currentPeriodValues.length <= 0 ? (
          <div className={styles.no_data}>
            <Typography>No Data Found</Typography>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={273}>
            <AreaChart
              data={(activeData as any)?.[activeNetworkFilter]?.currentPeriodValues}
              margin={{
                top: 10,
                right: 30,
                left: 0,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="4.45%" stopColor="rgba(98, 122, 228, 0.4)" />
                  <stop offset="70.89%" stopColor="rgba(255, 194, 133, 0.4)" />
                </linearGradient>
              </defs>
              <XAxis dataKey="timestamp" tick={CustomizedAxisTick} />
              <YAxis
                tickFormatter={(val: number, index: number) => {
                  if (index === 0) return '';
                  return numericHelper(val, { trimTo: 5, shorten: true, forceTrim: true });
                }}
              />
              <Tooltip
                labelFormatter={() =>
                  PerformanceTabHelper.PerformanceTitle[
                    activeNetworkFilter as keyof typeof PerformanceTabHelper.PerformanceTitle
                  ]
                }
                formatter={(value: any, name: string) => [value, name]}
              />
              <Area type="monotone" dataKey="value" stroke="#8597EA" fill="url(#colorGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      {Number(conversionMetricCards?.length) > 0 && (
        <div className={styles.conversion_matrics}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Conversion Metrics
            </Typography>
          </div>
          <div className={styles.cards_container}>
            {conversionMetricCards?.map(({ key, ...item }) => (
              <PerformanceCard {...item} key={key} loading={performanceLoading} />
            ))}
          </div>
        </div>
      )}
      {Number(engagementMetricCards?.length) > 0 && (
        <div className={styles.engagement_metrics}>
          <div className={styles.header_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Engagement Metrics
            </Typography>
            <div className={styles.button_group_container}>
              <Button
                label="Unique Views"
                size="small"
                variant={viewButton === 'unique' ? 'primary' : 'tertiary'}
                data-active={viewButton === 'unique'}
                onClick={() => setViewButton('unique')}
              />
              <Button
                label="Total Views"
                size="small"
                variant={viewButton === 'total' ? 'primary' : 'tertiary'}
                data-active={viewButton === 'total'}
                onClick={() => setViewButton('total')}
              />
            </div>
          </div>
          <div className={styles.cards_container}>
            {engagementMetricCards?.map(({ key, ...item }) => (
              <PerformanceCard
                {...item}
                key={key}
                loading={performanceLoading}
                active={key === activeNetworkFilter}
                onClick={() => setActiveNetworkFilter(key)}
              />
            ))}
          </div>
          {performanceLoading ? (
            <Skeleton variant="rectangular" animation="wave" height={273} />
          ) : (activeData as any)?.[activeNetworkFilter]?.currentPeriodValues.length <= 0 ? (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={273}>
              <AreaChart
                data={(activeData as any)?.[activeNetworkFilter]?.currentPeriodValues}
                margin={{
                  top: 10,
                  right: 30,
                  left: 0,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="4.45%" stopColor="rgba(98, 122, 228, 0.4)" />
                    <stop offset="70.89%" stopColor="rgba(255, 194, 133, 0.4)" />
                  </linearGradient>
                </defs>
                <XAxis dataKey="timestamp" tick={CustomizedAxisTick} />
                <YAxis
                  tickFormatter={(val: number, index: number) => {
                    if (index === 0) return '';
                    return numericHelper(val, { trimTo: 5, shorten: true, forceTrim: true });
                  }}
                />
                <Tooltip
                  labelFormatter={() =>
                    PerformanceTabHelper.PerformanceTitle[
                      activeNetworkFilter as keyof typeof PerformanceTabHelper.PerformanceTitle
                    ]
                  }
                  formatter={(value: any, name: string) => [value, name]}
                />
                <Area type="monotone" dataKey="value" stroke="#8597EA" fill="url(#colorGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
};

export default PerformanceTabCommonComponent;
