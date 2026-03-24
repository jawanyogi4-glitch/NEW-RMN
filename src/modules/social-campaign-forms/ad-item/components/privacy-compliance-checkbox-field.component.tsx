import { TriangleAlert } from 'lucide-react';
import { CarterCheckbox, carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { InfoIcon } from '@/lib/icons';
import styles from '../styles/privacy-compliance-section.module.scss';

interface PrivacyComplianceCheckboxFieldProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  helpText: string;
  warningMessage?: string;
  onChange: (checked: boolean) => void;
}

const PrivacyComplianceCheckboxField: React.FC<PrivacyComplianceCheckboxFieldProps> = ({
  label,
  checked,
  disabled = false,
  helpText,
  warningMessage,
  onChange,
}) => {
  return (
    <div className={styles.checkbox_field}>
      <div className={styles.checkbox_label_wrapper}>
        <CarterCheckbox checked={checked} disabled={disabled} onChange={({ target }) => onChange(target.checked)} />
        <div className={styles.label_with_icon}>
          <Typography variant="body-medium" color={carterColors['text-800']}>
            {label}
          </Typography>
          <Tooltip title={helpText} placement="right-end">
            <button type="button" className={styles.info_icon_button} aria-label={`Information about ${label}`}>
              <InfoIcon color={carterColors['text-800']} size={16} />
            </button>
          </Tooltip>
        </div>
      </div>

      {warningMessage && (
        <div className={styles.warning_message}>
          <div className={styles.warning_icon}>
            <TriangleAlert size={16} color={carterColors['yellow-700']} />
          </div>
          <Typography variant="body-regular" color={carterColors['text-500']}>
            {warningMessage}
          </Typography>
        </div>
      )}
    </div>
  );
};

export default PrivacyComplianceCheckboxField;
