import { carterColors, Typography } from 'shyftlabs-dsl';
import { Dialog } from '@/lib/material-ui';
import styles from './progress-dialog.module.scss';

type TProgressDialog = {
  loading?: boolean;
  title?: string;
  subtitle?: string;
  description?: string;
};

const ProgressDialog: React.FC<TProgressDialog> = props => {
  const { loading, title, subtitle, description } = props;
  return (
    <Dialog maxWidth="xs" fullWidth open={!!loading}>
      <div className={styles.container}>
        <div className={styles.header}>
          {!!title && (
            <Typography variant="subtitle-semibold" color={carterColors['text-800']}>
              {title}
            </Typography>
          )}
          {!!subtitle && (
            <Typography variant="body-regular" color={carterColors['text-200']}>
              {subtitle}
            </Typography>
          )}
        </div>
        <div className={styles.ellipsis_icon}>
          <span></span>
          <span></span>
          <span></span>
        </div>
        {!!description && (
          <Typography variant="body-medium" color={carterColors['brand-500']}>
            {description}
          </Typography>
        )}
      </div>
    </Dialog>
  );
};

export default ProgressDialog;
