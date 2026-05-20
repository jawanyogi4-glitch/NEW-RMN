import React, { useMemo } from 'react';
import { ResponsiveContainer, ComposedChart, CartesianGrid, XAxis, YAxis, Bar, Line, Tooltip } from 'recharts';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { OffsitePerformanceResponse } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import styles from '../../../../styles/optimization-tab.module.scss';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MonthlySpendChartTabComponent = ({ networkPerformance }: { networkPerformance: OffsitePerformanceResponse }) => {
  const chartData = useMemo(() => {
    const spendByMonth = new Map<string, number>();
    const spendValues = networkPerformance?.overallAdSpend?.currentPeriodValues ?? [];
    spendValues.forEach((item: any) => {
      const month = MONTHS[new Date(item.timestamp).getMonth()];
      spendByMonth.set(month, (spendByMonth.get(month) ?? 0) + item.value);
    });

    return MONTHS.map(month => ({
      name: month,
      spend: spendByMonth.get(month) ?? 0,
      hasData: spendByMonth.has(month),
    }));
  }, [networkPerformance]);

  return (
    <div className={styles.spend_container}>
      <div className={styles.spend_heading_container}>
        <Typography variant="caption-bold" color={carterColors['text-600']}>
          Monthly Spend
        </Typography>
        {(networkPerformance?.overallAdSpend?.currentTotalValue ?? 0) > 0 && (
          <Typography variant="caption-bold" color={carterColors['text-600']}>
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
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ left: 20, right: 20, top: 20, bottom: 20 }}>
              <CartesianGrid stroke="#f5f5f5" />
              <XAxis dataKey="name" scale="band" />
              <YAxis width={60} />
              <Tooltip />
              <Bar dataKey="spend" barSize={20} fill={carterColors['brand-200']} tooltipType="none" />
              <Line type="monotone" dataKey="spend" stroke={carterColors['brand-500']} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className={styles.no_data}>
          <Typography>No Data Found</Typography>
        </div>
      )}
    </div>
  );
};

export default MonthlySpendChartTabComponent;
