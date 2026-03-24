import { carterColors, CarterRadio, Tooltip, Typography } from 'shyftlabs-dsl';
import { AdItemType } from 'types';
import { useMemo } from 'react';
import { AD_ITEM_FORM_NOTE } from '@/common/constants';
import { AD_TYPE_OPTIONS } from '@/common/picker-options';
import { InfoIcon } from '@/lib/icons';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from './ad-type-picker.module.scss';

interface IAdTypePicker {
  disabled?: boolean;
  selected?: AdItemType;
  hiddenTypes?: Array<AdItemType>;
  handleAdSelect?: (value: AdItemType) => void;
  withMargin?: boolean;
}

const AdTypePicker: React.FC<IAdTypePicker> = props => {
  const { disabled, selected, withMargin = true, handleAdSelect, hiddenTypes = [] } = props;
  const { isAdvertiser } = useUser();
  const { adAssets } = useConfigs();

  const adTypeOptions = useMemo(() => {
    let options = AD_TYPE_OPTIONS;
    if (hiddenTypes?.length) {
      options = options.filter(item => !hiddenTypes.includes(item.value as AdItemType));
    }
    return options;
  }, [hiddenTypes, adAssets]);

  if (isAdvertiser) {
    return (
      <Typography verticalPadding="24px" fontWeight="Medium">
        Note: {AD_ITEM_FORM_NOTE.Sponsored}
      </Typography>
    );
  }
  return (
    <div className={styles.container} data-space={withMargin} data-wrap={hiddenTypes.length > 0}>
      {adTypeOptions.map(item => (
        <button
          type="button"
          className={styles.ad_type_card}
          disabled={disabled}
          data-checked={item.value === selected}
          onClick={() => handleAdSelect?.(item.value as AdItemType)}
        >
          <div className={styles.radio_wrapper}>
            <CarterRadio
              label={item.label}
              disabled={disabled}
              checked={item.value === selected}
              onChange={() => handleAdSelect?.(item.value as AdItemType)}
            />
            <Tooltip key={item.id} title={(AD_ITEM_FORM_NOTE as any)[item.value]} placement="top">
              <InfoIcon color={disabled ? carterColors['grey-700'] : carterColors['text-800']} size={14} />
            </Tooltip>
          </div>
          <img alt={item.label} src={(adAssets as any)?.[item.id]} />
        </button>
      ))}
    </div>
  );
};

export default AdTypePicker;
