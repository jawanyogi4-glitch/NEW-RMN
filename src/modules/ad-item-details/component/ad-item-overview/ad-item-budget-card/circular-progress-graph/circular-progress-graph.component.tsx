import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from './circular-progress-graph.module.scss';

interface Props {
  percent: number | string;
}

const CircularProgress = ({ percent }: Props) => {
  return (
    <div className={styles.wrapper}>
      <div
        className={styles.circle}
        style={{
          background: `conic-gradient(${carterColors['green-500']} 0% ${percent}%,${carterColors['grey-200']} ${percent}% 100%)`,
        }}
      >
        <div className={styles.hole} />
        <div className={styles.inner_text}>
          <Typography variant="body-semibold" color={carterColors['text-700']}>
            {percent}%
          </Typography>
        </div>
      </div>
    </div>
  );
};

export default CircularProgress;
