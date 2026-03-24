import { Button } from 'shyftlabs-dsl';
import { PlusIcon } from '@/lib/icons';
import styles from '../styles/integrate-ad-account.module.scss';

interface ISocialIntegrationsActions {
  channelCode: string;
  onAddSeat: () => void;
}

const SocialIntegrationsActions: React.FC<ISocialIntegrationsActions> = props => {
  const { channelCode: _channelCode, onAddSeat } = props;

  return (
    <div className={styles.container}>
      <Button
        label="Add New Seat"
        variant="primary"
        size="small"
        icon={<PlusIcon />}
        iconPosition="left"
        onClick={onAddSeat}
      />
    </div>
  );
};

export default SocialIntegrationsActions;
