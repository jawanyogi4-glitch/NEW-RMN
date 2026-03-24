import { Cell, Label, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Maybe } from 'types';
import { getSpendPortion, numericHelper } from '@/common/helpers';
import styles from '../../styles/components/charts/advertiser-chart.module.scss';

const colors = [
  carterColors.yellow,
  carterColors['orange-700'],
  carterColors['light-blue'],
  carterColors.purple,
  carterColors.pink,
];

type AdvertiserChartProps = {
  data: {
    name: string;
    value: number;
    portion?: Maybe<number>;
  }[];
  total?: string | number;
};

const AdvertiserChart: React.FC<AdvertiserChartProps> = ({ data, total = 1 }) => {
  return (
    <div className={styles.container}>
      <div className={styles.charts_container}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            {total === 0 ? (
              <Pie
                cx="50%"
                cy="50%"
                data={[{ name: 'No Data', value: 1 }]}
                innerRadius={55}
                outerRadius={80}
                dataKey="value"
                fill="#eeeeee"
              >
                <Label
                  value={numericHelper(total, { append: '$', defaultValue: '$0.00' })}
                  position="centerBottom"
                  fill="#000000"
                />
                <Label value="Ad Spend" position="centerTop" className={styles.text_wrap} />
              </Pie>
            ) : (
              <Pie cx="50%" cy="50%" data={data} innerRadius={55} outerRadius={80} fill="#8884d8" dataKey="value">
                <Label value={numericHelper(total, { append: '$' })} position="centerBottom" fill="#000000" />
                <Label value="Ad Spend" position="centerTop" className={styles.text_wrap} />
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
            )}
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className={styles.legend_container}>
        {data.map((item, index) => (
          <div key={item.name} className={styles.legend_wrapper}>
            <div className={styles.inner_legion}>
              <span className={styles.legend_dot} style={{ backgroundColor: colors[index % colors.length] }} />
              <Typography trimLength={20}>{item.name}</Typography>
            </div>
            <Typography>{getSpendPortion({ total, value: item.value })}%</Typography>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdvertiserChart;
