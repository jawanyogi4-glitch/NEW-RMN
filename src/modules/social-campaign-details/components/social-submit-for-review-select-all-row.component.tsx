import { carterColors, Checkbox, Typography } from 'carter-dsl';
import styles from '../styles/social-submit-for-review-select-all-row.module.scss';

type SocialSubmitForReviewSelectAllRowProps = {
  label?: string;
  checked?: boolean;
  indeterminate?: boolean;
  selected?: number;
  found?: number;
  foundLabel?: string;
  disabled?: boolean;
  variant?: 'header' | 'section';
  onCheckChange: (checked: boolean) => void;
};

const SocialSubmitForReviewSelectAllRow: React.FC<SocialSubmitForReviewSelectAllRowProps> = props => {
  const {
    disabled,
    label,
    foundLabel = 'Found:',
    checked,
    indeterminate,
    onCheckChange = () => {},
    selected,
    found,
    variant = 'header',
  } = props;

  const containerClassName = variant === 'section' ? styles.section_container : styles.container;

  return (
    <div className={containerClassName}>
      <div className={styles.checkbox_row}>
        <Checkbox
          checked={!!checked}
          indeterminate={indeterminate}
          disabled={disabled}
          onCheckedChange={value => onCheckChange(Boolean(value))}
        />
        <Typography variant="body-medium" color={carterColors['text-secondary']}>
          {label || (Number(selected) > 0 ? `${selected} Selected` : 'Select All')}
        </Typography>
      </div>
      <Typography className={styles.found_label} variant="body-medium" color={carterColors['text-secondary']}>
        {`${foundLabel} ${found || '...'}`}
      </Typography>
    </div>
  );
};

export default SocialSubmitForReviewSelectAllRow;
