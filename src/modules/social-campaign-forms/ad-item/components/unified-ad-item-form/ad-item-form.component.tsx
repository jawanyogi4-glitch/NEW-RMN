import React from 'react';
import { useRouter } from 'next/router';
import logger from '@/common/logger';
import styles from '../../styles/social-ad-item-form.module.scss';
import UnifiedAdItemSetupForm from './forms/unified-ad-details-form/unified-ad-setup-form.component';
import UnifiedAdItemBudgetBiddingForm from './forms/unified-ad-item-budget-bidding-form/unified-ad-item-budget-bidding-form.component';
import UnifiedAdItemTargetingForm from './forms/unified-ad-item-targeting-form/unified-ad-item-targeting-form.component';
import UnifiedAdItemPlacementInventoryForm from './forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-inventory-form.component';

interface IEnhancedAdItemForm {
  activeFormSection: string;
  validatedForms?: string[];
  validationErrors?: Record<string, string[]>;
  onSectionValidate?: (section: string) => Promise<boolean>;
  getSectionErrors?: (section: string) => string[];
  onFormValidation?: (section: string, isValid: boolean) => void;
  onNavigateNext?: () => void;
}

export interface IFormSectionProps {
  isEditMode?: boolean;
  isValidated?: boolean;
  validationErrors?: string[];
  onValidate?: () => Promise<boolean>;
  onValidationChange?: (isValid: boolean) => void;
  onNavigateNext?: () => void;
}

const UnifiedAdItemForm: React.FC<IEnhancedAdItemForm> = ({
  activeFormSection,
  validatedForms = [],
  // validationErrors = {},
  onSectionValidate,
  getSectionErrors,
  onFormValidation,
  onNavigateNext,
}) => {
  const router = useRouter();
  const isFormValidated = (section: string) => validatedForms.includes(section);
  const getSectionValidationErrors = (section: string) => getSectionErrors?.(section) || [];

  const handleSectionValidation = async (section: string) => {
    if (!onSectionValidate) {
      return false;
    }
    try {
      const isValid = await onSectionValidate(section);
      onFormValidation?.(section, isValid);
      return isValid;
    } catch (error) {
      logger.error(error);
      return false;
    }
  };

  const getCommonFormProps = (section: string): IFormSectionProps => ({
    isEditMode: !!router?.query?.adItemId,
    isValidated: isFormValidated(section),
    validationErrors: getSectionValidationErrors(section),
    onValidate: () => handleSectionValidation(section),
    onValidationChange: (isValid: boolean) => onFormValidation?.(section, isValid),
    onNavigateNext,
  });

  const getActiveFormSection = (activeFormSection: string) => {
    const commonProps = getCommonFormProps(activeFormSection);

    switch (activeFormSection) {
      case 'details':
        return <UnifiedAdItemSetupForm {...commonProps} />;
      case 'budget':
        return <UnifiedAdItemBudgetBiddingForm {...commonProps} />;
      case 'targeting':
        return <UnifiedAdItemTargetingForm {...commonProps} />;
      case 'placement':
        return <UnifiedAdItemPlacementInventoryForm {...commonProps} />;
      default:
        return null;
    }
  };

  return <div className={styles.container}>{getActiveFormSection(activeFormSection)}</div>;
};

export default UnifiedAdItemForm;
