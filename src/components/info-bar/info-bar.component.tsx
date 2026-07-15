import { Button, ButtonProps, carterColors, Typography } from 'shyftlabs-dsl';
import { InfoIcon } from '@/lib/icons';
import styles from './info-bar.module.scss';

interface IInfoBar {
  message: string;
  icon?: React.ReactNode;
  title?: string;
  hideShadow?: boolean;
  actionButton?: ButtonProps;
}

const InfoBar: React.FC<IInfoBar> = props => {
  const { title, message, icon = <InfoIcon />, hideShadow, actionButton } = props;
  return (
    <div className={styles.container} data-hide-shadow={hideShadow}>
      <div className={styles.icon}>{icon}</div>
      <div className={styles.content}>
        {title && (
          <Typography variant="body-semibold" color={carterColors['brand-500']}>
            {title}
          </Typography>
        )}
        <Typography variant="body-regular" color={carterColors['text-600']}>
          {message}
        </Typography>
      </div>
      {actionButton?.label && (
        <div className={styles.cta}>
          <Button variant="text-only" size="small" {...actionButton} />
        </div>
      )}
    </div>
  );
};

export default InfoBar;
