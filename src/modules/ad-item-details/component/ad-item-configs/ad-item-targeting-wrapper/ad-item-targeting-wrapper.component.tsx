import { PropsWithChildren } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from './ad-item-targeting-wrapper.module.scss';

type TAdItemTargetingWrapper = {
  title: string;
};

const AdItemTargetingWrapper: React.FC<PropsWithChildren<TAdItemTargetingWrapper>> = props => {
  const { title, children } = props;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
      </div>
      <div className={styles.body}>{children}</div>
    </div>
  );
};

export default AdItemTargetingWrapper;
