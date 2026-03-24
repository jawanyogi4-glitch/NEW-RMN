import { CarterCheckbox, CarterSwitch, Tooltip } from 'shyftlabs-dsl';
import { InfoIcon } from '@/lib/icons';
import TargetingFormHelperCard from '@/modules/campaign-forms/common/targeting-form-helper-card/targeting-form-helper-card.component';
import useUser from '@/contexts/user-data/user-data.hook';
import { getAutoFillTargetingModeSelectionContent } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
import { AutoFillTargetingType } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting-form.helper';
import styles from './autofill-level-selection.module.scss';

interface IAutoFillLevelSelection {
  selectedLevel?: AutoFillTargetingType;
  autoGenerateCreative?: boolean;
  handleLevelChange: (type: AutoFillTargetingType) => void;
  handleAutoGenerateCreativeCheck: (checked: boolean) => void;
}

const AutoFillLevelSelection: React.FC<IAutoFillLevelSelection> = props => {
  const { autoGenerateCreative, selectedLevel, handleLevelChange, handleAutoGenerateCreativeCheck } = props;
  const { isAdvertiser, isPublisher } = useUser();
  const infoArr = getAutoFillTargetingModeSelectionContent(isAdvertiser);

  return (
    <div className={styles.container}>
      <TargetingFormHelperCard content={infoArr} className={styles.info_wrapper} />
      <div className={styles.radio_group}>
        {isPublisher && (
          <CarterSwitch
            checked={selectedLevel === 'ad-item'}
            onChange={() => handleLevelChange('ad-item')}
            label="Generate Ad Item Targeting"
            id="ad-item-targeting"
          />
        )}
        <div className={styles.toggle_info}>
          <CarterSwitch
            checked={selectedLevel === 'creative'}
            onChange={() => handleLevelChange('creative')}
            label="Generate Creative Level Targeting"
            id="creative-level-targeting"
          />
          <Tooltip title={'Recommended For Sponsored Ads'}>
            <InfoIcon size={16} />
          </Tooltip>
        </div>
      </div>
      <div className={styles.checkbox_container}>
        <CarterCheckbox
          className={styles.checkbox}
          checked={autoGenerateCreative}
          disabled={selectedLevel === 'creative'}
          onChange={({ target }) => handleAutoGenerateCreativeCheck(target.checked)}
          label="Auto generate Creative for these products"
        />
      </div>
    </div>
  );
};

export default AutoFillLevelSelection;
