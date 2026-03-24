import { carterColors, CarterDateRangePicker, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useSSPPerformanceHelper } from '@/modules/yield/ssp-helpers/ssp-performance.helper';
import PerformanceCard from '@/modules/dashboard/components/common/performance-card.component';
import { formatNumber, numericHelper } from '@/common/helpers';
import { CustomizedAxisTick } from '@/modules/yield/yield-helpers/yield-table.helpers';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import styles from './ssp-performance.module.scss';

const SSPPerformance: React.FC = () => {
  const { query } = useRouter();
  const { isLoading, cards, chart, helper } = useSSPPerformanceHelper({ sspId: query.id as string });

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <Typography variant="subtitle-medium" color={carterColors['text-900']}>
          Overall Performance
        </Typography>
        <CarterDateRangePicker {...helper.datePickerConfigs} />
      </div>
      <div className={styles.cards_wrapper}>
        {cards.list.map(({ key, ...item }) => (
          <PerformanceCard
            {...item}
            key={key}
            title={
              <div className={styles.title_container}>
                {item.title}
                {(item as any)?.icon}
              </div>
            }
            loading={isLoading}
            active={cards.isActive(key)}
            activeClass={cards.isActive(key) ? styles.active_card : ''}
            onClick={() => cards.handleClick(key)}
          />
        ))}
      </div>
      <div>
        {chart.data.length > 0 ? (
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
        ) : (
          <NoDataPlaceholder title="No Data Found" description=" " />
        )}
      </div>
    </div>
  );
};

export default SSPPerformance;
