import { CarterCheckbox, CarterRadio } from 'shyftlabs-dsl';
import Image from 'next/image';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from './unified-ad-type-picker.module.scss';

type TOption = { label: string; value: string; disabled?: boolean };

interface IUnifiedAdTypePicker {
  disabled?: boolean;
  selected?: string | Array<string>;
  options: Array<TOption>;
  handleAdSelect?: (value: string | Array<string>) => void;
  withMargin?: boolean;
  multiple?: boolean;
}

const UnifiedAdTypePicker: React.FC<IUnifiedAdTypePicker> = props => {
  const { disabled, selected, withMargin = true, handleAdSelect, options, multiple = false } = props;
  const { adAssets } = useConfigs();

  const isChecked = (adType: string) => {
    if (Array.isArray(selected)) {
      return selected?.includes(adType);
    }
    return selected === adType;
  };

  const isDisabled = (item: TOption) => {
    if (disabled || item.disabled) return true;

    // For single selection mode (PMP/Preferred Deal)
    if (!multiple && Array.isArray(selected)) {
      // Disable other options if one is already selected and this isn't the selected one
      return selected.length > 0 && !selected.includes(item.value);
    }

    return false;
  };

  const handleAdSelectLocal = (adType: string) => {
    if (handleAdSelect) {
      if (Array.isArray(selected)) {
        const isPreviouslySelected = selected?.includes(adType);

        if (multiple) {
          // Multiple selection mode
          const newSelection = isPreviouslySelected ? selected.filter(sel => sel !== adType) : selected.concat(adType);
          handleAdSelect(newSelection);
        } else {
          // Single selection mode - toggle on/off or replace
          const newSelection = isPreviouslySelected ? [] : [adType];
          handleAdSelect(newSelection);
        }
      } else {
        // Fallback for non-array selected (backwards compatibility)
        handleAdSelect(adType);
      }
    }
  };

  return (
    <div className={styles.container} data-disabled={disabled} data-space={withMargin}>
      {options.map(item => (
        <button
          type="button"
          key={item.value}
          className={styles.ad_type_card}
          disabled={isDisabled(item)}
          data-disabled={isDisabled(item)}
          data-checked={isChecked(item.value)}
          onClick={() => handleAdSelectLocal(item.value)}
        >
          <div className={styles.radio_wrapper}>
            {multiple ? (
              <CarterCheckbox label={item.label} disabled={isDisabled(item)} checked={isChecked(item.value)} readOnly />
            ) : (
              <CarterRadio label={item.label} disabled={isDisabled(item)} checked={isChecked(item.value)} readOnly />
            )}
          </div>
          <Image
            alt={item.label}
            className={styles.ad_type_image}
            src={
              item.value === 'DISPLAY'
                ? adAssets?.displayAd ?? '/placeholder.png'
                : item.value === 'VIDEO'
                ? adAssets?.videoAd ?? '/placeholder.png'
                : item.value === 'PRODUCT'
                ? adAssets?.productAd ?? '/placeholder.png'
                : adAssets?.nativeFixed ?? '/placeholder.png'
            }
            width={150}
            height={150}
          />
        </button>
      ))}
    </div>
  );
};

export default UnifiedAdTypePicker;
