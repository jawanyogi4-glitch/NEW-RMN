import { carterColors, Typography } from 'shyftlabs-dsl';
import CheckBox from '@/components/checkbox/checkbox.component';
import styles from './select-all-row.module.scss';

type TSelectAllRow = {
  label?: string;
  checked?: boolean;
  indeterminate?: boolean;
  selected?: number;
  found?: number;
  foundLabel?: string;
  disabled?: boolean;
  onCheckChange: (checked: boolean) => void;
};

const SelectAllRow: React.FC<TSelectAllRow> = props => {
  const {
    disabled,
    label,
    foundLabel = `Found:`,
    checked,
    indeterminate,
    onCheckChange = () => {},
    selected,
    found,
  } = props;
  return (
    <div className={styles.container}>
      <div className={styles.checkbox_row}>
        <CheckBox
          checked={!!checked}
          className={styles.checkbox_style}
          checkboxProps={{
            indeterminate,
            disabled,
            className: styles.checkbox,
          }}
          onChange={({ target }) => onCheckChange(target.checked)}
        />
        <Typography variant="body-medium" color={carterColors['text-600']}>
          {label || (Number(selected) > 0 ? `${selected} Selected` : `Select All`)}
        </Typography>
      </div>
      <Typography variant="body-medium" color={carterColors['text-600']}>
        {`${foundLabel} ${found || '...'}`}
      </Typography>
    </div>
  );
};

export default SelectAllRow;
