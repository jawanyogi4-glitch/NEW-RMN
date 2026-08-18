/**
 * Constants for placement validation
 */
export const REQUIRED_COMPLETION_STEPS = 4;

/**
 * Interface for placement validation result
 */
export interface PlacementValidationResult {
  canSave: boolean;
  hasPartialPlacements: boolean;
  requiredValidations: string[];
}

/**
 * Interface for form values with inventory placements
 */
export interface FormValuesWithInventory {
  inventory?: {
    placements?: any[];
  };
}

/**
 * Interface for progress with completion count
 */
export interface FormProgress {
  completed: number;
}

/**
 * Validation interface for form validation methods
 */
export interface FormValidation {
  validateForm: (section: string, values: any) => Promise<boolean>;
  validateAllForms: (values: any) => Promise<boolean>;
}

/**
 * Check if form has partial placements selected
 */
export const hasPartialPlacementsSelected = (formValues: FormValuesWithInventory): boolean => {
  return !!(
    formValues?.inventory?.placements &&
    Array.isArray(formValues.inventory.placements) &&
    formValues.inventory.placements.length > 0
  );
};

/**
 * Determine if the form can be saved based on completion progress or partial placements.
 */
export const canSaveWithPartialPlacements = (
  formValues: FormValuesWithInventory,
  progress: FormProgress,
  validatedForms: string[] = [],
): boolean => {
  if (progress.completed >= REQUIRED_COMPLETION_STEPS) {
    return true;
  }
  const hasPartialPlacements = hasPartialPlacementsSelected(formValues);
  return hasPartialPlacements && validatedForms.includes('details') && validatedForms.includes('budget');
};

/**
 * Get validation result for placement form
 */
export const getPlacementValidationResult = (
  formValues: FormValuesWithInventory,
  progress: FormProgress,
  validatedForms: string[] = [],
): PlacementValidationResult => {
  const hasPartialPlacements = hasPartialPlacementsSelected(formValues);
  const canSave = canSaveWithPartialPlacements(formValues, progress, validatedForms);

  const requiredValidations: string[] = [];
  if (hasPartialPlacements && progress.completed < REQUIRED_COMPLETION_STEPS) {
    requiredValidations.push('details', 'budget');
  }

  return {
    canSave,
    hasPartialPlacements,
    requiredValidations,
  };
};

/**
 * Validate required sections for partial placement save
 * Returns true if all required sections are valid, false otherwise
 */
export const validateRequiredSectionsForPartialSave = async (
  validation: FormValidation,
  formValues: any,
  requiredSections: string[] = ['details', 'budget'],
): Promise<{ isValid: boolean; errorMessage?: string }> => {
  try {
    const validationPromises = requiredSections.map(section => validation.validateForm(section, formValues));

    const validationResults = await Promise.all(validationPromises);
    const allValid = validationResults.every(result => result === true);

    if (!allValid) {
      const sectionNames = requiredSections.join(' and ');
      return {
        isValid: false,
        errorMessage: `Please complete the ${sectionNames} sections before saving`,
      };
    }

    return { isValid: true };
  } catch (error) {
    console.error('Error validating required sections:', error);
    return {
      isValid: false,
      errorMessage: 'An error occurred during validation. Please try again.',
    };
  }
};

/**
 * Validate all sections for complete form save
 * Returns true if all sections are valid, false otherwise
 */
export const validateAllSectionsForCompleteSave = async (
  validation: FormValidation,
  formValues: any,
): Promise<{ isValid: boolean; errorMessage?: string }> => {
  try {
    const allValid = await validation.validateAllForms(formValues);

    if (!allValid) {
      return {
        isValid: false,
        errorMessage: 'Please complete all required fields before saving',
      };
    }

    return { isValid: true };
  } catch (error) {
    console.error('Error validating all sections:', error);
    return {
      isValid: false,
      errorMessage: 'An error occurred during validation. Please try again.',
    };
  }
};
