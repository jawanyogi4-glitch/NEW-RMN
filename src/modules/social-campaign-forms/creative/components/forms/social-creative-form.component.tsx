import { Button, carterColors } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useRef, useMemo } from 'react';
import isEqual from 'lodash/isEqual';
import { BookUser, ChevronRight, ImagePlus, PanelsLeftBottom } from 'lucide-react';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import UnifiedTargetingFormField from '@/modules/social-campaign-forms/common/unified-taregting-form-field/unified-taregting-form-field.component';
import { useCreativeFormContext } from '../../context/creative-form.provider';
import { UnifiedCreativeFormInput } from '../../../helpers/creative-form-type';
import { StudioTemplatePanelRef } from '../studio-template.component';
import ConfirmSwitchModal from '../confirm-switch-modal.component';
import { useSocialCreativeData } from '../../hooks/useSocialCreativeData.hook';
import { usePlacementManager } from '../../hooks/usePlacementManager.hook';
import { useAdTypeManager } from '../../hooks/useAdTypeManager.hook';
import { useTabManager } from '../../hooks/useTabManager.hook';
import { useCreativeFormConfig } from '../../utils/creative-form.utils';
import styles from '../../styles/social-creative-form.module.scss';
import SocialCreativeFormFields from './social-creative-form-fields.component';
import SocialCreativeContent from './social-creative-content.component';

const SocialCreativeForm: React.FC = () => {
  const { isViewMode, isEditMode } = useCreativeFormContext();
  const {
    touched,
    errors,
    values,
    setValues,
    setFieldValue,
    setFieldTouched,
    handleChange,
    submitForm,
    isValid,
    initialValues,
  } = useFormikContext<UnifiedCreativeFormInput>();

  const isUserDirty = useMemo(() => {
    const { generatePlacements: _v, ...restValues } = values as any;
    const { generatePlacements: _i, ...restInitial } = initialValues as any;
    return !isEqual(restValues, restInitial);
  }, [values, initialValues]);

  const { adItem } = useAdItemDetails();
  const templatePanelRef = useRef<StudioTemplatePanelRef>(null);

  const { unifiedCreativeSizesData, campaignConfig, socialPlacements, hasCarterDsp } = useSocialCreativeData({
    adItem,
    adType: values?.adType,
  });

  // Get form configuration
  const {
    isNativeAdType,
    hasAllTemplateFields,
    hasNoTemplateFields,
    creativeSizeOptions,
    fieldConfig,
    adTypeOptions,
    previewImages,
    selectedPlacements,
    allPlacements,
  } = useCreativeFormConfig({
    values,
    adItem,
    campaignConfig,
    socialPlacements,
  });

  // Button group options with icons.
  // In create mode, never disable Upload so user can switch back from Template; in edit mode disable when creative has templates.
  const buttonGroupOptions = [
    ...(values.adType !== 'NATIVE'
      ? [
          {
            title: 'Upload',
            icon: <ImagePlus />,
            disabled: isEditMode && hasAllTemplateFields,
          },
        ]
      : []),
    {
      title: 'Templates',
      icon: <PanelsLeftBottom />,
      disabled: hasNoTemplateFields,
    },
  ];

  // Manage placements
  const { selectedPlacementsDetailed, handleUpdateSelectedPlacement, handleUpdateBatchPlacements } =
    usePlacementManager({
      isEditMode: isEditMode ?? false,
      values,
      socialPlacements,
      allPlacements,
      setFieldValue,
    });

  // Handle ad type changes
  const { handleAdTypeChange } = useAdTypeManager({
    values,
    setValues,
    setFieldTouched,
    adTypeOptions,
    isEditMode: isEditMode ?? false,
    restrictAdTypesToAdItem: Number(adItem?.adTypes?.length) > 0,
  });

  // Manage tab switching
  const {
    currentOption,
    hasFieldEdited,
    showWarningModal,
    warningMessage,
    isTemplateFlowValid,
    setHasFieldEdited,
    changeTabs,
    handleConfirmSwitch,
    handleCancelSwitch,
  } = useTabManager({
    values,
    setFieldValue,
    hasAllTemplateFields,
    hasCarterDsp,
    isNativeAdType,
    isEditMode: isEditMode ?? false,
  });

  return (
    <UnifiedTargetingFormField
      header={{
        icon: <BookUser />,
        title: 'Creative',
        subtitle: 'Set precise displaying details for your creatives *',
      }}
      defaultOpen
      actionTitle="Creative"
      actionable={!isViewMode}
      noPadding
      topRounded
      allowCollapse={false}
      showFullHeight={true}
    >
      <div className={styles.container}>
        <div className={styles.sub_container}>
          <SocialCreativeFormFields
            values={values}
            touched={touched}
            errors={errors}
            isViewMode={isViewMode || false}
            isEditMode={isEditMode || false}
            handleChange={handleChange}
            setFieldValue={setFieldValue}
            creativeSizeOptions={creativeSizeOptions}
            adTypeOptions={adTypeOptions}
            handleAdTypeChange={handleAdTypeChange}
            adItem={adItem}
          />

          <SocialCreativeContent
            values={values}
            isNativeAdType={isNativeAdType}
            hasCarterDsp={hasCarterDsp}
            isViewMode={isViewMode || false}
            currentOption={currentOption}
            buttonGroupOptions={buttonGroupOptions}
            changeTabs={changeTabs}
            socialPlacements={socialPlacements}
            selectedPlacementsDetailed={selectedPlacementsDetailed}
            handleUpdateSelectedPlacement={handleUpdateSelectedPlacement}
            handleUpdateBatchPlacements={handleUpdateBatchPlacements}
            submitForm={submitForm}
            setHasFieldEdited={setHasFieldEdited}
            hasFieldEdited={hasFieldEdited}
            templatePanelRef={templatePanelRef}
            fieldConfig={fieldConfig}
            previewImages={previewImages}
            selectedPlacements={selectedPlacements}
            unifiedCreativeSizesData={unifiedCreativeSizesData}
          />

          <div className={styles.navigate_to_next}>
            {currentOption === 'Templates' ? (
              <Button
                icon={<ChevronRight color={carterColors['brand-600']} />}
                variant="tertiary"
                label="Review & Submit"
                disabled={isViewMode || !isTemplateFlowValid || !isUserDirty}
                onClick={async () => {
                  if (templatePanelRef.current) {
                    await templatePanelRef.current.triggerReview();
                  }
                }}
              >
                Review & Submit
              </Button>
            ) : (
              <Button
                icon={<ChevronRight color={carterColors['brand-600']} />}
                variant="tertiary"
                label="Save & Proceed"
                disabled={isViewMode || !isValid || !isUserDirty}
                onClick={submitForm}
              >
                Save & Proceed
              </Button>
            )}
          </div>
        </div>
      </div>
      <ConfirmSwitchModal
        open={showWarningModal}
        title="Confirm Tab Switch"
        description={warningMessage}
        confirmLabel="Continue"
        cancelLabel="Stay"
        onConfirm={handleConfirmSwitch}
        onCancel={handleCancelSwitch}
      />
    </UnifiedTargetingFormField>
  );
};

export default SocialCreativeForm;
