import { carterColors, Checkbox, Typography } from 'carter-dsl';
import styles from './select-all-row.module.scss';

type TSelectAllRow = {
  label?: string;
  checked?: boolean;
  indeterminate?: boolean;
  selected?: number;
  found?: number;
  foundLabel?: string;
  disabled?: boolean;
  className?: string;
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
    className,
  } = props;
  const containerClassName = [styles.container, className].filter(Boolean).join(' ');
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
          {label || (Number(selected) > 0 ? `${selected} Selected` : `Select All`)}
        </Typography>
      </div>
      <Typography variant="body-medium" color={carterColors['text-secondary']}>
        {`${foundLabel} ${found || '...'}`}
      </Typography>
    </div>
  );
};

export default SelectAllRow;
