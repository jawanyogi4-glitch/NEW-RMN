import { carterColors, Typography } from 'shyftlabs-dsl';
import Image from 'next/image';
import { Skeleton } from '@/lib/material-ui';
import { OffsiteAdType } from '@/common/constants';
import { UNIFIED_AD_TYPE_CARD_META } from './ad-type-card-content.config';
import { resolveUnifiedAdTypeImage } from './unified-ad-type-assets.config';
import styles from './unified-ad-type-picker.module.scss';

type TOption = { label: string; value: string; disabled?: boolean };

interface IUnifiedAdTypePicker {
  disabled?: boolean;
  selected?: string | Array<string>;
  options: Array<TOption>;
  handleAdSelect?: (value: string | Array<string>) => void;
  withMargin?: boolean;
  multiple?: boolean;
  loading?: boolean;
}

const CARD_IMAGE_DIM = 96;

const UnifiedAdTypePicker: React.FC<IUnifiedAdTypePicker> = props => {
  const { disabled, selected, withMargin = true, handleAdSelect, options, multiple = false, loading = false } = props;

  const isChecked = (adType: string) => {
    if (Array.isArray(selected)) {
      return selected?.includes(adType);
    }
    return selected === adType;
  };

  const isDisabled = (item: TOption) => {
    if (disabled || item.disabled) return true;

    if (!multiple && Array.isArray(selected)) {
      return selected.length > 0 && !selected.includes(item.value);
    }

    return false;
  };

  const handleAdSelectLocal = (adType: string) => {
    if (handleAdSelect) {
      if (Array.isArray(selected)) {
        const isPreviouslySelected = selected?.includes(adType);

        if (multiple) {
          const newSelection = isPreviouslySelected ? selected.filter(sel => sel !== adType) : selected.concat(adType);
          handleAdSelect(newSelection);
        } else {
          const newSelection = isPreviouslySelected ? [] : [adType];
          handleAdSelect(newSelection);
        }
      } else {
        handleAdSelect(adType);
      }
    }
  };

  if (loading) {
    return (
      <div className={styles.container} data-disabled={disabled} data-space={withMargin}>
        {new Array(5).fill('').map((_, index) => (
          <Skeleton variant="rounded" height={220} key={index} />
        ))}
      </div>
    );
  }

  return (
    <div className={styles.container} data-disabled={disabled} data-space={withMargin}>
      {options.map(item => {
        const meta = UNIFIED_AD_TYPE_CARD_META[item.value as OffsiteAdType];
        const imageSrc = resolveUnifiedAdTypeImage(item.value);
        const checked = isChecked(item.value);
        const itemDisabled = isDisabled(item);

        return (
          <button
            type="button"
            key={item.value}
            className={styles.ad_type_card}
            disabled={itemDisabled}
            data-disabled={itemDisabled}
            data-checked={checked}
            aria-label={item.label}
            aria-pressed={checked}
            onClick={() => handleAdSelectLocal(item.value)}
          >
            <div className={styles.card_media} aria-hidden>
              <Image
                alt=""
                className={styles.ad_type_image}
                src={imageSrc}
                width={CARD_IMAGE_DIM}
                height={CARD_IMAGE_DIM}
                sizes={`${CARD_IMAGE_DIM}px`}
              />
            </div>

            <div className={styles.card_title_block}>
              <Typography variant="body-bold" color={carterColors['text-900']} textAlign="center">
                {item.label}
              </Typography>
            </div>

            <div className={styles.card_description}>
              <Typography variant="caption-regular" color={carterColors['text-700']} textAlign="center">
                {meta?.description}
              </Typography>
            </div>
            {meta ? (
              <div className={styles.tag_row}>
                {meta.tags.map(tag => (
                  <div key={tag} className={styles.tag_pill}>
                    <Typography variant="caption-regular" color={carterColors['brand-700']}>
                      {tag}
                    </Typography>
                  </div>
                ))}
              </div>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};

export default UnifiedAdTypePicker;
