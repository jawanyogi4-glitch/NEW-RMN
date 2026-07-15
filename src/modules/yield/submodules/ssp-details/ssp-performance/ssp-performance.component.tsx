import { carterColors, CarterDateRangePicker, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useSSPPerformanceHelper } from '@/modules/yield/ssp-helpers/ssp-performance.helper';
import { formatNumber, numericHelper } from '@/common/helpers';
import { CustomizedAxisTick } from '@/modules/yield/yield-helpers/yield-overview.helper';
import { CircleArrowRight } from '@/lib/icons';
import styles from './ssp-performance.module.scss';

const SSPPerformance: React.FC = () => {
  const { query } = useRouter();
  const { cards, chart, helper } = useSSPPerformanceHelper({ sspId: query.id as string });

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Overall Performance
        </Typography>
        <CarterDateRangePicker {...helper.datePickerConfigs} />
      </div>
      <div className={styles.performance_cards_container}>
        {cards.list.map(item => {
          const growthMode = item.growth > 0 ? 'positive' : item.growth < 0 ? 'negative' : '';
          return (
            <button
              type="button"
              key={item.key}
              className={styles.performance_card}
              data-active={cards.isActive(item.key)}
              onClick={() => cards.handleClick(item.key)}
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
      {chart.data.length > 0 && (
        <div className={styles.chart_container}>
          <ResponsiveContainer width="100%" height={273}>
            <AreaChart
              data={chart.data}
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
              <Tooltip formatter={(value: any, name: string) => [formatNumber(value), name]} />
              <Area type="monotone" dataKey="value" stroke="#8597EA" fill="url(#colorGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default SSPPerformance;
