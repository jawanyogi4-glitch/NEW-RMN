import { carterColors, Typography } from 'shyftlabs-dsl';
import { CheckSquareIcon } from 'lucide-react';
import styles from './no-changes-placeholder.module.scss';

interface NoChangesPlaceholderProps {
  message: string;
  withPadding?: boolean;
}

const NoChangesPlaceholder = ({ message, withPadding }: NoChangesPlaceholderProps) => {
  return (
    <div className={`${styles.no_changes_wrapper}${withPadding ? ` ${styles.with_padding}` : ''}`}>
      <div className={styles.no_changes_container}>
        <CheckSquareIcon color={carterColors['green-500']} />
        <Typography textAlign="center" variant="body-large-semibold">
          {message}
        </Typography>
      </div>
    </div>
  );
};

export default NoChangesPlaceholder;
