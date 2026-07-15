import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, XAxis, YAxis, Area, AreaChart, Tooltip as RechartsTooltip } from 'recharts';
import useSWR from 'swr';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { formatNumber, numericHelper } from '@/common/helpers';
import { DATE_FORMAT } from '@/common/constants';
import YieldDetailsService from '@/services/yield/yield-details.service';
import { useDashboardContext } from '@/modules/dashboard/context/dashboard.context';
import { CircleArrowRight } from '@/lib/icons';
import { CustomizedAxisTick, getYieldPerformanceCards } from '../../yield-helpers/yield-overview.helper';
import styles from './yield-info.module.scss';

const YieldInfoSectionComponent = (props: any) => {
  const { id } = props;
  const { dates } = useDashboardContext();
  const [activeNetworkFilter, setActiveNetworkFilter] = useState('totalRequests');

  const yieldDetailsService = useMemo(() => new YieldDetailsService(), []);

  const { data: yieldPerformanceById } = useSWR(
    {
      key: 'yield-details-performance-by-id',
      id,
      startDate: dates.startDate?.format(DATE_FORMAT.DEFAULT),
      endDate: dates.endDate?.format(DATE_FORMAT.DEFAULT),
    },
    payload =>
      payload.id && payload.startDate && payload.endDate
        ? yieldDetailsService.yieldGroupPerformanceById({
            id: payload.id,
            filters: {
              dashboardFromDate: payload.startDate,
              dashboardToDate: payload.endDate,
            },
          })
        : undefined,
  );

  const performanceCards = getYieldPerformanceCards(yieldPerformanceById?.yieldGroupPerformanceById ?? undefined);

  const chartData = performanceCards.find(card => card.key === activeNetworkFilter)?.currentPeriodValues ?? [];

  return (
    <div className={styles.info_section_wrap}>
      <div className={styles.performance_cards_container}>
        {performanceCards.map(item => {
          const growthMode = item.growth > 0 ? 'positive' : item.growth < 0 ? 'negative' : '';
          return (
            <button
              type="button"
              key={item.key}
              className={styles.performance_card}
              data-active={item.key === activeNetworkFilter}
              onClick={() => setActiveNetworkFilter(item.key)}
            >
              <div>
                <Typography variant="caption-medium" color={carterColors['text-600']}>
                  {item.title}
                </Typography>
                <Typography variant="body-large-semibold" color={carterColors['text-800']}>
                  {item.value}
                </Typography>
              </div>
              <div className={styles.growth_container} data-mode={growthMode}>
                <Typography variant="caption-semibold" color={carterColors['text-800']}>
                  {item.growth}%
                </Typography>
                <div className={styles.growth_icon_container}>
                  <CircleArrowRight size={14} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {chartData.length > 0 && (
        <div className={styles.chart_container}>
          <ResponsiveContainer width="100%" height={273}>
            <AreaChart
              data={chartData}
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
              <RechartsTooltip formatter={(value: any, name: string) => [formatNumber(value), name]} />
              <Area type="monotone" dataKey="value" stroke="#8597EA" fill="url(#colorGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default YieldInfoSectionComponent;
