import { CarterRadio, Typography, TypographyVariant } from 'shyftlabs-dsl';
import { FormHelperText } from '@/lib/material-ui';
import styles from './inventory-readioGroup.module.scss';

interface IInventoryRadioGroup {
  options: any[];
  labelProps: {
    label: string;
    variant: TypographyVariant;
  };
  error?: {
    isError: boolean;
    message: string;
  };
  required?: boolean;
  disabled?: boolean;
  selectedValue: string;
  handleChange: (value: any) => void;
}
const InventoryRadioGroup: React.FC<IInventoryRadioGroup> = props => {
  const { options, labelProps, required, selectedValue, disabled, error, handleChange } = props;
  return (
    <div className={styles.radioGroup}>
      {required ? (
        <Typography variant={labelProps.variant}>{labelProps.label}&nbsp;&#x2a;</Typography>
      ) : (
        <Typography variant={labelProps.variant}>{labelProps.label}</Typography>
      )}
      <div className={styles.radioItems}>
        {options.map(opt => (
          <div key={opt?.id} className={`${styles.item} ${selectedValue === opt.value ? styles.selected : null}`}>
            <CarterRadio
              className={styles.toggleAndLabel}
              label={opt.label}
              disabled={disabled && selectedValue !== opt.value}
              checked={selectedValue === opt.value}
              id={opt.value as string}
              onChange={() => handleChange(opt)}
            />
            <div className={styles.image_wrapper}>
              <img alt={opt.label} src={opt.image} data-selected={selectedValue === opt.value} />
            </div>
          </div>
        ))}
      </div>
      {error?.isError && <FormHelperText className={styles.formErrors}>{error?.message}</FormHelperText>}
    </div>
  );
};

export default InventoryRadioGroup;
