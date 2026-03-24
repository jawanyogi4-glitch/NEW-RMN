import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { AlertTriangleIcon } from '@/lib/icons';
import styles from '../styles/campaign-review-warning.module.scss';

interface ICampaignReviewWarning {
  description?: string;
  onCloseClick: () => void;
  onProceedClick: () => void;
}

const CampaignReviewWarning: React.FC<ICampaignReviewWarning> = props => {
  const { description = '', onCloseClick, onProceedClick } = props;
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <AlertTriangleIcon className={styles.alert_icon} size={24} />
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Submitted request will be updated
        </Typography>
      </div>
      <div className={styles.body_container}>
        <Typography>{description}</Typography>
        <Typography fontWeight="Semibold">Are you sure to proceed?</Typography>
      </div>
      <div className={styles.footer_container}>
        <Button variant="warning" className={styles.cancel_action} size="small" label="Cancel" onClick={onCloseClick} />
        <Button
          variant="primary"
          className={styles.primary_action}
          size="small"
          label="Yes, Proceed"
          onClick={onProceedClick}
        />
      </div>
    </div>
  );
};

export default CampaignReviewWarning;
