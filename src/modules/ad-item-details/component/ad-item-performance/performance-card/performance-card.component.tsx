import { carterColors, Typography } from 'shyftlabs-dsl';
import { ArrowUp } from '@/lib/icons';
import styles from './performance-card.module.scss';

type TPerformanceCard = {
  title: String;
  value?: string | number;
  trend?: number;
  active?: boolean;
  onClick?: () => void;
};

const PerformanceCard: React.FC<TPerformanceCard> = props => {
  const { active = false, title, value, trend, onClick } = props;
  return (
    <button
      className={styles.container}
      type="button"
      onClick={onClick}
      data-clickable={!!onClick}
      data-active={active}
    >
      <div className={styles.text_container}>
        <Typography variant="caption-medium" color={carterColors['text-600']}>
          {title}
        </Typography>
        <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
          {value}
        </Typography>
      </div>
      {trend !== undefined && (
        <div className={styles.trend_container} data-negative={Number(trend) < 0}>
          {Number(trend) !== 0 && <ArrowUp />}
          <Typography
            {...(Number(trend) !== 0 && {
              color: Number(trend) > 0 ? carterColors['green-700'] : carterColors['red-700'],
            })}
          >
            {trend}%
          </Typography>
        </div>
      )}
    </button>
  );
};

export default PerformanceCard;
