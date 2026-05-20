import { Image as ImageIcon } from 'lucide-react';
import { AdItemType, UnifiedCreativeSize } from 'types';
import UnifiedTargetingFormField from '@/modules/social-campaign-forms/common/unified-taregting-form-field/unified-taregting-form-field.component';
import { isUnifiedAudioAdType, isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import { isAdType } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import CreativeCards from '../creative-cards.component';
import CreativeStudio from '../creative-studio.component';
import SocialCreativeCarousel from '../social-creative-carousel.component';
import { PlacementWithSelected, ChannelData } from '../../../ad-item/helper/placement.types';
import { StudioTemplatePanelRef } from '../studio-template.component';
import styles from '../../styles/social-creative-form.module.scss';

interface SocialCreativeContentProps {
  values: any;
  isNativeAdType: boolean;
  hasCarterDsp: boolean;
  isViewMode: boolean;
  currentOption: string;
  buttonGroupOptions: Array<{ title: string; icon: any; disabled?: boolean }>;
  changeTabs: (option: string) => void;
  socialPlacements: any;
  selectedPlacementsDetailed: PlacementWithSelected[];
  handleUpdateSelectedPlacement: (placement: PlacementWithSelected, operation: 'add' | 'remove') => void;
  handleUpdateBatchPlacements: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
  submitForm: () => Promise<void>;
  setHasFieldEdited: (edited: boolean) => void;
  hasFieldEdited: boolean;
  templatePanelRef: React.RefObject<StudioTemplatePanelRef>;
  fieldConfig: any;
  previewImages: any[];
  selectedPlacements: string[];
  unifiedCreativeSizesData: any;
}

const SocialCreativeContent: React.FC<SocialCreativeContentProps> = ({
  values,
  isNativeAdType,
  hasCarterDsp,
  isViewMode,
  currentOption,
  buttonGroupOptions,
  changeTabs,
  socialPlacements,
  selectedPlacementsDetailed,
  handleUpdateSelectedPlacement,
  handleUpdateBatchPlacements,
  submitForm,
  setHasFieldEdited,
  hasFieldEdited,
  templatePanelRef,
  fieldConfig,
  previewImages,
  selectedPlacements,
  unifiedCreativeSizesData,
}) => {
  if (isNativeAdType && hasCarterDsp) {
    return (
      <div className={styles.social_card}>
        <div className={styles.form_row_container}>
          <div className={styles.social_form_row}>
            <div className={styles.element_row_container}>
              <UnifiedTargetingFormField
                header={{
                  icon: <ImageIcon />,
                  title: 'Creative Upload',
                  subtitle: 'Upload all the relevant images as per the placements selected, in High Definition',
                }}
                actionTitle="Creative Upload"
                defaultOpen
                actionable={!isViewMode}
                noPadding
                topRounded
                allowCollapse={false}
                buttonGroupOptions={buttonGroupOptions}
                activeOption="Templates"
                onOptionChange={option => changeTabs(option)}
                showFullHeight={true}
              >
                <CreativeStudio
                  ref={templatePanelRef}
                  currentTab={currentOption}
                  socialPlacements={
                    socialPlacements
                      ? { channels: (socialPlacements.channels ?? []) as ChannelData[] }
                      : { channels: [] }
                  }
                  selectedPlacementsDetailed={selectedPlacementsDetailed}
                  onUpdateSelectedPlacement={handleUpdateSelectedPlacement}
                  onUpdateBatchPlacements={handleUpdateBatchPlacements}
                  formValues={values}
                  onSubmitAfterUpload={submitForm}
                  setHasFieldEdited={setHasFieldEdited}
                  hasFieldEdited={hasFieldEdited}
                />
              </UnifiedTargetingFormField>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Native without Carter DSP OR Video: Show native card form
  if (!isAdType(values?.adType as AdItemType, AdItemType.Display)) {
    return (
      <div className={styles.social_card}>
        <div className={styles.form_row_container}>
          <div className={styles.social_form_row}>
            <div className={styles.element_row_container}>
              <CreativeCards fieldConfig={fieldConfig} adType={values?.adType} />
            </div>

            <div className={styles.creative_preview}>
              <SocialCreativeCarousel
                images={previewImages}
                selectedPlacements={selectedPlacements}
                showIndicators={true}
                showCounter={true}
                format={
                  isUnifiedVideoLikeAdType(values?.adType)
                    ? 'VIDEO'
                    : isUnifiedAudioAdType(values?.adType)
                      ? 'AUDIO'
                      : 'IMAGE'
                }
                adType={values?.adType}
                unifiedCreativeSizes={(unifiedCreativeSizesData?.content ?? []).filter(
                  (item: any): item is UnifiedCreativeSize => Boolean(item),
                )}
                selectedCreativeSizes={values.size || []}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Display ad type: Show Creative Card form AND Creative Upload section
  if (isAdType(values?.adType as AdItemType, AdItemType.Display)) {
    return (
      <div className={styles.social_card}>
        <div className={styles.form_row_container}>
          <div className={styles.social_form_row}>
            <div className={styles.element_row_container}>
              <CreativeCards fieldConfig={fieldConfig} adType={values?.adType} />
            </div>
          </div>
        </div>

        <UnifiedTargetingFormField
          header={{
            icon: <ImageIcon />,
            title: 'Creative Upload',
            subtitle: 'Upload all the relevant images as per the placements selected, in High Definition',
          }}
          actionTitle="Creative Upload"
          defaultOpen
          actionable={!isViewMode}
          noPadding
          topRounded
          allowCollapse={false}
          buttonGroupOptions={buttonGroupOptions}
          activeOption={currentOption}
          onOptionChange={option => changeTabs(option)}
          showFullHeight={true}
        >
          <CreativeStudio
            ref={templatePanelRef}
            currentTab={currentOption}
            socialPlacements={
              socialPlacements ? { channels: (socialPlacements.channels ?? []) as ChannelData[] } : { channels: [] }
            }
            selectedPlacementsDetailed={selectedPlacementsDetailed}
            onUpdateSelectedPlacement={handleUpdateSelectedPlacement}
            onUpdateBatchPlacements={handleUpdateBatchPlacements}
            formValues={values}
            onSubmitAfterUpload={submitForm}
            setHasFieldEdited={setHasFieldEdited}
            hasFieldEdited={hasFieldEdited}
          />
        </UnifiedTargetingFormField>
      </div>
    );
  }

  return null;
};

export default SocialCreativeContent;
