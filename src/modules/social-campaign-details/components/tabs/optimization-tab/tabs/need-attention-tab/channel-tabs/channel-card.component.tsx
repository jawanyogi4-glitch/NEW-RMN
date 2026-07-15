import { Skeleton } from '@mui/material';
import React from 'react';
import { Typography, carterColors, StatusChip } from 'shyftlabs-dsl';
import { OffsitePerformanceResponse } from 'types';
import { ResponsiveContainer, ComposedChart, CartesianGrid, XAxis, YAxis, Bar, Line, Tooltip } from 'recharts';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { OptimizationTabHelper } from '@/modules/social-campaign-details/helpers/optimization-tab.helper';
import styles from '../need-attention-tab.module.scss';

const trendLabel = (pct: number) => (pct === 0 ? '0%' : `${pct > 0 ? '+' : ''}${pct.toFixed(0)}%`);

const ChannelCardTabComponent = ({
  networkPerformance,
  performanceLoading,
}: {
  networkPerformance: OffsitePerformanceResponse;
  performanceLoading: boolean;
}) => {
  const chartData = OptimizationTabHelper.getSpendChartData(networkPerformance);
  const performanceCards = OptimizationTabHelper.getPerformanceCards(networkPerformance, {
    isLoading: performanceLoading,
  });
  return (
    <div className={styles.card_wrapper}>
      <div className={styles.spend_container}>
        <div className={styles.spend_heading_container}>
          <Typography variant="caption-bold" color={carterColors['text-600']}>
            Monthly Spend
          </Typography>
          {(networkPerformance?.overallAdSpend?.currentTotalValue ?? 0) > 0 && (
            <Typography variant="caption-medium" color={carterColors['text-500']}>
              Total:{' '}
              {
                <NumericHelper
                  value={networkPerformance?.overallAdSpend?.currentTotalValue || 0}
                  config={{ trimTo: 2 }}
                  fallback="--"
                />
              }{' '}
              YTD
            </Typography>
          )}
        </div>
        {networkPerformance ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid stroke="#f5f5f5" vertical={false} />
              <XAxis dataKey="name" tickLine={false} />
              <YAxis width={20} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="spend" barSize={20} fill={carterColors['brand-200']} tooltipType="none" />
              <Line type="monotone" dataKey="spend" stroke={carterColors['brand-500']} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <Skeleton width="100%" height={120} animation="wave" variant="rectangular" />
        )}
      </div>
      <div className={styles.card_container}>
        {performanceCards.map(item =>
          item.title === 'skeleton' || !('currentValue' in item) ? (
            <div key={item.key} className={styles.card_wrapper}>
              <Skeleton width="100%" height={120} animation="wave" variant="rectangular" />
            </div>
          ) : (
            <div key={item.key} className={styles.card_wrapper}>
              <div className={styles.heading_wrapper}>
                <Typography variant="caption-bold" color={carterColors['text-600']}>
                  {item.title}
                </Typography>
                <Typography
                  variant="caption-bold"
                  color={item.onTarget ? carterColors['green-500'] : carterColors['red-500']}
                >
                  {trendLabel(item.growthPercentage)}
                </Typography>
              </div>
              <div className={styles.progress_container}>
                <div className={styles.progress_wrapper}>
                  <Typography variant="h3-semibold" color={carterColors['text-900']}>
                    <NumericHelper
                      value={item.currentValue}
                      config={{ trimTo: 2 }}
                      mode={item.unit === '%' ? 'percentage' : item.unit === '$' ? 'currency' : 'none'}
                      fallback="--"
                    />
                    {item.unit === 'x' && 'x'}
                  </Typography>
                  <Typography variant="body-medium" color={carterColors['text-500']}>
                    <NumericHelper
                      value={item.idealValue}
                      config={{ trimTo: 2 }}
                      mode={item.unit === '%' ? 'percentage' : item.unit === '$' ? 'currency' : 'none'}
                      fallback="--"
                    />
                    {item.unit === 'x' && 'x'}
                  </Typography>
                </div>
                <div className={styles.bar_wrapper}>
                  <div className={styles.bar_container} style={{ width: `${item.grow}%` }} />
                </div>
              </div>
              <StatusChip
                variant={item.onTarget ? 'active' : 'deleted'}
                label={item.onTarget ? 'On Target' : item.lowerIsBetter ? 'Above Target' : 'Below Target'}
              />
            </div>
          ),
        )}
      </div>
    </div>
  );
};

export default ChannelCardTabComponent;
