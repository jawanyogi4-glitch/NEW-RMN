import { carterColors, CarterRadio, Typography } from 'shyftlabs-dsl';
import styles from './radio-with-note.module.scss';

interface IRadioWithNote {
  item: Record<'label' | 'value' | 'note', string>;
  checked: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

const RadioWithNote: React.FC<IRadioWithNote> = props => {
  const { item, checked, className = '', disabled, onChange } = props;
  return (
    <button
      className={`${styles.container} ${className}`}
      onClick={() => onChange(item.value)}
      type="button"
      key={item.value}
      disabled={disabled}
      data-checked={checked}
    >
      <div className={styles.title_wrapper}>
        <CarterRadio disabled={disabled} checked={checked} readOnly aria-label={item.label} />
        <Typography variant="body-medium" color={carterColors['text-800']} fontFamily="Roboto" >
          {item.label}
        </Typography>
      </div>
      <Typography variant="caption-regular" color={carterColors['text-800']}>
        {item.note}
      </Typography>
    </button>
  );
};

export default RadioWithNote;
