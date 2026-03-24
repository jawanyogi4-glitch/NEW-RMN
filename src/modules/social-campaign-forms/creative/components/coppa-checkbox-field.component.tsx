import { TriangleAlert } from 'lucide-react';
import { CarterCheckbox, carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { InfoIcon } from '@/lib/icons';
import styles from '../styles/coppa-checkbox-field.module.scss';

interface CoppaCheckboxFieldProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

const CoppaCheckboxField: React.FC<CoppaCheckboxFieldProps> = ({ checked, disabled = false, onChange }) => {
  return (
    <div className={styles.container}>
      <div className={styles.label_wrapper}>
        <Typography variant="body-regular" color={carterColors['text-800']}>
          COPPA Allowed
        </Typography>
        <Tooltip
          // eslint-disable-next-line max-len
          title="Enable if this creative is safe for children under 13. Child-safe creatives have no tracking pixels and appropriate content. Child-safe creatives can run on both general and child-directed sites."
          placement="right-end"
        >
          <button type="button" className={styles.info_icon_button} aria-label="Information about COPPA Allowed">
            <InfoIcon color={carterColors['text-800']} size={16} />
          </button>
        </Tooltip>
      </div>

      <div className={styles.checkbox_wrapper}>
        <div className={styles.checkbox_container}>
          <CarterCheckbox checked={checked} disabled={disabled} onChange={({ target }) => onChange(target.checked)} />
          <Typography variant="body-medium" color={carterColors['text-800']}>
            Child-Safe Creative
          </Typography>
        </div>

        <div className={styles.warning_message}>
          <div className={styles.warning_icon}>
            <TriangleAlert size={16} color={carterColors['yellow-700']} />
          </div>
          <Typography variant="body-regular" color={carterColors['text-500']}>
            This ad will be filtered out for child-directed traffic (COPPA). Only enable if ad content is appropriate
            for children.
          </Typography>
        </div>
      </div>
    </div>
  );
};

export default CoppaCheckboxField;
