import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { CheckSquareIcon } from '@/lib/icons';
import styles from './changes-tab.module.scss';

const ChangesTab = () => {
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Change History
        </Typography>
        <Button label="Clear" disabled size="small" variant="secondary" />
      </div>
      <div className={styles.body_container}>
        <CheckSquareIcon color={carterColors['green-500']} />
        <Typography textAlign="center" variant="body-large-semibold">
          No changes found
        </Typography>
      </div>
    </div>
  );
};

export default ChangesTab;
