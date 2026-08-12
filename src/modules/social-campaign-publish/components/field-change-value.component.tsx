import React from 'react';
import { MediaPlanFieldChange } from 'types';
import useAccount from '@/contexts/account/account-data.hook';
import { formatFieldChangeValue } from '../helpers/media-plan-field-change.helper';
import styles from '../styles/field-change-value.module.scss';

type FieldChangeValueProps = {
  change: MediaPlanFieldChange;
};

const FieldChangeValue: React.FC<FieldChangeValueProps> = ({ change }) => {
  const { timeZone } = useAccount();
  const oldDisplay = formatFieldChangeValue(change.oldValue, change.field, timeZone);
  const newDisplay = formatFieldChangeValue(change.newValue, change.field, timeZone);

  return (
    <span className={styles.container}>
      <span className={styles.old_value}>{oldDisplay}</span>
      <span className={styles.arrow} aria-hidden>
        →
      </span>
      <span className={styles.new_value}>{newDisplay}</span>
    </span>
  );
};

export default FieldChangeValue;
