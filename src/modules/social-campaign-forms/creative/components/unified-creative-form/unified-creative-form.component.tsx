import { useFormikContext } from 'formik';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import { useCreativeFormConfig } from '../../utils/creative-form.utils';
import { useSocialCreativeData } from '../../hooks/useSocialCreativeData.hook';
import styles from './unified-creative-form.module.scss';
import CreativeSetup from './common/creative-setup/creative-setup.component';
import CreativeDescription from './common/creative-description/creative-description.component';
import UnifiedDisplayCreativeSection from './unified-display-form/unified-display-creative-section.component';
import UnifiedNativeCreativeSection from './unified-native-form/unified-native-creative-section.component';
import UnifiedAudioForm from './unified-audio-form/unified-audio-form.component';
import UnifiedVideoCreativeSection from './unified-video-form/unified-video-creative-section.component';

const UnifiedCreativeForm = () => {
  const { values } = useFormikContext<UnifiedCreativeFormInput>();
  const { adItem } = useAdItemDetails();

  const { campaignConfig, socialPlacements, isCampaignConfigLoading } = useSocialCreativeData({
    adItem,
    adType: values?.adType as string,
  });

  const { adTypeOptions = [], creativeSizeOptions = [] } = useCreativeFormConfig({
    values,
    adItem,
    campaignConfig,
    socialPlacements,
  });

  return (
    <div className={styles.container}>
      <CreativeSetup
        adTypeOptions={adTypeOptions}
        creativeSizeOptions={creativeSizeOptions}
        isCampaignConfigLoading={isCampaignConfigLoading}
      />
      <CreativeDescription />
      {values.adType === 'AUDIO' && <UnifiedAudioForm socialPlacements={socialPlacements} />}
      {values.adType === 'DISPLAY' && <UnifiedDisplayCreativeSection socialPlacements={socialPlacements} />}
      {values.adType === 'NATIVE' && <UnifiedNativeCreativeSection socialPlacements={socialPlacements} />}
      {isUnifiedVideoLikeAdType(values.adType) && <UnifiedVideoCreativeSection socialPlacements={socialPlacements} />}
    </div>
  );
};

export default UnifiedCreativeForm;
