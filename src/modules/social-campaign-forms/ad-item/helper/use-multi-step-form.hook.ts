import { useState, useCallback, useEffect } from 'react';
import * as yup from 'yup';
import { UnifiedAdItemInput, UnifiedCampaign } from 'types';
import { createStepValidationSchemas } from '@/common/schemas/social-ad-item-schema.yup';

export const useMultiStepValidation = (formValues?: UnifiedAdItemInput, campaign?: UnifiedCampaign, timeZone?: string) => {
  const [validatedForms, setValidatedForms] = useState<string[]>([]);
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});

  const validateAllFormsOnChange = useCallback(async (values: UnifiedAdItemInput) => {
    const formSections = ['details', 'budget', 'targeting', 'placement'];
    const newValidationErrors: Record<string, string[]> = {};
    const newValidatedForms: string[] = [];

    for (const section of formSections) {
      try {
        const stepSchemas = createStepValidationSchemas(campaign, timeZone);
        const schema = stepSchemas[section as keyof typeof stepSchemas];

        if (schema) {
          await schema.validate(values, { abortEarly: false });
          newValidatedForms.push(section);
        } else {
          newValidatedForms.push(section);
        }
      } catch (error) {
        if (error instanceof yup.ValidationError) {
          const errors = error.inner.map(err => err.message);
          newValidationErrors[section] = errors;
        }
      }
    }

    setValidatedForms(newValidatedForms);
    setValidationErrors(newValidationErrors);
  }, [campaign, timeZone]);

  useEffect(() => {
    if (formValues) {
      validateAllFormsOnChange(formValues);
    }
  }, [formValues, validateAllFormsOnChange]);

  const createValidationFunction = useCallback(() => {
    return async (
      formSection: string,
      values: UnifiedAdItemInput,
      setFieldTouched?: (field: string, touched: boolean, validate?: boolean) => void,
    ): Promise<boolean> => {
      try {
        const stepSchemas = createStepValidationSchemas(campaign, timeZone);
        const schema = stepSchemas[formSection as keyof typeof stepSchemas];

        if (!schema) {
          return true;
        }

        await schema.validate(values, { abortEarly: false });

        setValidatedForms(prev => {
          const updated = prev.includes(formSection) ? prev : [...prev, formSection];
          return updated;
        });

        setValidationErrors(prev => {
          const updated = { ...prev };
          delete updated[formSection];
          return updated;
        });

        return true;
      } catch (error) {
        setValidatedForms(prev => {
          const updated = prev.filter(form => form !== formSection);
          return updated;
        });
        if (error instanceof yup.ValidationError) {
          const errors = error.inner.map(err => err.message);
          setValidationErrors(prev => ({ ...prev, [formSection]: errors }));

          if (setFieldTouched) {
            error.inner.forEach(err => {
              if (err.path) {
                setFieldTouched(err.path, true, false);
              }
            });
          }
        }

        return false;
      }
    };
  }, [campaign, timeZone]);

  const validateAllForms = useCallback(
    async (values: UnifiedAdItemInput): Promise<boolean> => {
      const formSections = ['details', 'budget', 'targeting', 'placement'];
      const validateFn = createValidationFunction();
      const results = await Promise.all(formSections.map(section => validateFn(section, values)));
      return results.every(Boolean);
    },
    [createValidationFunction],
  );

  const getSectionErrors = useCallback(
    (section: string): string[] => {
      return validationErrors[section] || [];
    },
    [validationErrors],
  );

  const getValidationProgress = useCallback(() => {
    return {
      completed: validatedForms.length,
      total: 4,
      percentage: (validatedForms.length / 4) * 100,
    };
  }, [validatedForms]);

  const resetValidation = useCallback(() => {
    setValidatedForms([]);
    setValidationErrors({});
  }, []);

  const markSectionAsValidated = useCallback((section: string) => {
    setValidatedForms(prev => {
      const updated = prev.includes(section) ? prev : [...prev, section];
      return updated;
    });
  }, []);

  const validateForm = async (
    formSection: string,
    values: UnifiedAdItemInput,
    setFieldTouched?: (field: string, touched: boolean, validate?: boolean) => void,
  ): Promise<boolean> => {
    const fn = createValidationFunction();
    try {
      const result = await fn(formSection, values, setFieldTouched);
      return result;
    } catch (_error) {
      return false;
    }
  };

  return {
    validatedForms,
    validationErrors,
    validateForm,
    validateAllForms,
    getSectionErrors,
    getValidationProgress,
    resetValidation,
    markSectionAsValidated,
    isFormValidated: (section: string) => {
      // For targeting section, check if prerequisites are met
      if (section === 'targeting') {
        const isTargetingValid = validatedForms.includes('targeting');
        const hasDetailsPrerequisite = validatedForms.includes('details');
        const hasBudgetPrerequisite = validatedForms.includes('budget');

        // Targeting is only considered validated if it passes its own validation
        // AND the prerequisite sections (details and budget) are validated
        return isTargetingValid && hasDetailsPrerequisite && hasBudgetPrerequisite;
      }

      // For all other sections, just check if they're in the validated forms
      return validatedForms.includes(section);
    },
  };
};

export { createStepValidationSchemas } from '@/common/schemas/social-ad-item-schema.yup';
