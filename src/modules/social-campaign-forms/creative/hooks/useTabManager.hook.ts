import { useState, useEffect, useMemo } from 'react';
import { normalizeAssetUrl } from '../helpers/creative-studio.helper';
import { isHtmlTemplate } from '../helpers/studio-template.helper';

interface UseTabManagerProps {
  values: any;
  setFieldValue: (field: string, value: any) => void;
  hasAllTemplateFields: boolean;
  hasCarterDsp: boolean;
  isNativeAdType: boolean;
  isEditMode: boolean;
}

export const useTabManager = ({
  values,
  setFieldValue,
  hasAllTemplateFields,
  hasCarterDsp,
  isNativeAdType,
  isEditMode,
}: UseTabManagerProps) => {
  const [hasFieldEdited, setHasFieldEdited] = useState<boolean>(false);
  const [showWarningModal, setShowWarningModal] = useState<boolean>(false);
  const [warningMessage, setWarningMessage] = useState<string>('');
  const [pendingOption, setPendingOption] = useState<string | null>(null);
  const [currentOption, setCurrentOption] = useState<string>(
    isEditMode && hasAllTemplateFields ? 'Templates' : 'Upload',
  );

  // Auto-switch to Templates tab only in edit mode when template fields are detected (saved creative has templates).
  // In create mode, allow user to switch back to Upload even after selecting a template.
  useEffect(() => {
    if ((isEditMode && hasAllTemplateFields) || (hasCarterDsp && isNativeAdType)) {
      setCurrentOption('Templates');
    }
  }, [isEditMode, hasAllTemplateFields, hasCarterDsp, isNativeAdType]);

  // Check if templates are assigned to placements
  const hasTemplatesAssigned = useMemo(() => {
    if (currentOption !== 'Templates') return false;
    const placementAssets = Array.isArray(values?.placementAsset) ? values.placementAsset : [];
    return placementAssets.some((asset: any) => isHtmlTemplate(asset?.asset_url));
  }, [currentOption, values?.placementAsset]);

  // Template flow validation
  const isTemplateFlowValid = useMemo(() => {
    if (currentOption !== 'Templates') return true;
    return !!(values?.name && hasTemplatesAssigned);
  }, [currentOption, values?.name, hasTemplatesAssigned]);

  // Handle tab change
  const changeTabs = (option: string) => {
    if (option === currentOption) return;
    const placementAssets = Array.isArray(values?.placementAsset) ? values.placementAsset : [];
    const assetUrls = normalizeAssetUrl(values?.assetUrl);

    // If nothing to lose, just switch
    if (!placementAssets?.length && assetUrls?.length === 0 && !hasFieldEdited) {
      setCurrentOption(option);
      return;
    }

    // Determine if confirmation is needed
    const needsConfirmation =
      (currentOption === 'Templates' && hasFieldEdited) || (currentOption === 'Upload' && assetUrls?.length > 0);

    if (needsConfirmation) {
      const message =
        currentOption === 'Templates'
          ? 'You have unsaved changes in the template. Switching tabs will discard these changes. Do you want to continue?'
          : 'Switching to Templates will remove uploaded assets. Do you want to continue?';
      setWarningMessage(message);
      setPendingOption(option);
      setShowWarningModal(true);
      return;
    }

    // No confirmation needed, clean and switch
    setFieldValue('placementAsset', []);
    if (currentOption === 'Upload') setFieldValue('assetUrl', '');
    setHasFieldEdited(false);
    setCurrentOption(option);
  };

  // Confirm switch
  const handleConfirmSwitch = () => {
    if (!pendingOption) return;
    setFieldValue('placementAsset', []);
    if (currentOption === 'Upload') setFieldValue('assetUrl', '');
    setHasFieldEdited(false);
    setCurrentOption(pendingOption);
    setShowWarningModal(false);
    setWarningMessage('');
    setPendingOption(null);
  };

  // Cancel switch
  const handleCancelSwitch = () => {
    setShowWarningModal(false);
    setWarningMessage('');
    setPendingOption(null);
  };

  return {
    currentOption,
    hasFieldEdited,
    showWarningModal,
    warningMessage,
    hasTemplatesAssigned,
    isTemplateFlowValid,
    setHasFieldEdited,
    changeTabs,
    handleConfirmSwitch,
    handleCancelSwitch,
  };
};
