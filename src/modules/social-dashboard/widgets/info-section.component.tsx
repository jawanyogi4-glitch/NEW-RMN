import React from 'react';
import { FetchResult } from '@apollo/client';
import { OffsiteCampaignInsightsQuery } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { Skeleton } from '@/lib/material-ui';
import PerformanceCard from '@/modules/dashboard/components/common/performance-card.component';
import { formatNumber, numericHelper } from '@/common/helpers';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../styles/social-dashboard.module.scss';
import { useSocialDashboardInfoHelper } from '../helpers/social-dashboard-info.helper';

const InfoSectionComponent = ({
  networkPerformance,
  isLoadingPerformance,
}: {
  networkPerformance?: FetchResult<OffsiteCampaignInsightsQuery>;
  isLoadingPerformance: boolean;
}) => {
  const { activeCard, performanceCards, chartData, handleCardClick } = useSocialDashboardInfoHelper({
    performance: networkPerformance?.data?.offsiteCampaignInsights,
    isLoading: isLoadingPerformance,
  });

  return (
    <div className={styles.info_section_wrap}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Network Performance
      </Typography>
      <div className={styles.cards_container}>
        {performanceCards.map(({ key, ...item }) => (
          <PerformanceCard
            {...item}
            key={key}
            active={activeCard === key}
            title={
              <div className={styles.title_container}>
                {item.title}
                {item?.icon}
              </div>
            }
            onClick={() => handleCardClick({ ...item, key })}
            loading={isLoadingPerformance}
          />
        ))}
      </div>
      {isLoadingPerformance ? (
        <Skeleton variant="rectangular" animation="wave" height={273} />
      ) : Number(chartData?.length) <= 0 ? (
        <div className={styles.no_data}>
          <Typography>No Data Found</Typography>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={273}>
          <AreaChart
            data={chartData ?? []}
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
            <XAxis dataKey="timestamp" tickFormatter={val => DateTimeParser(val).format(DATE_FORMAT.MMM_DD)} />
            <YAxis
              tickFormatter={(val: number, index: number) => {
                if (index === 0) return '';
                return numericHelper(val, { trimTo: 2, shorten: true, forceTrim: true });
              }}
            />
            <Tooltip formatter={(value, name) => [formatNumber(value), name]} />
            <Area type="monotone" dataKey="value" stroke="#8597EA" fill="url(#colorGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default InfoSectionComponent;
