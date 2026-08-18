import { Button } from 'shyftlabs-dsl';
import { UnifiedAdItemInput, UnifiedInventoryInput } from 'types';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useAccount from '@/contexts/account/account-data.hook';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { NextPageWithLayout } from '@/types/common';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import ROUTES from '@/common/routes';
import { getSocialCampaignJourneyLabels } from '@/modules/campaign/helpers/campaign-navigation.helper';
import SocialChannelProvider from '@/contexts/social-channels/social-channels.provider';
import AdItemFormProvider from '../context/ad-item-form.provider';
import SocialAdItemForm from '../components/unified-ad-item-form/ad-item-form.component';
import { useCampaignFormQueryHelper } from '../../campaign/helper/campaign-progress.helper';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import AdItemDetailsProvider from '../../contexts/ad-item-details.provider';
import { useMultiStepValidation } from '../helper/use-multi-step-form.hook';
import { usePlacementChannelReconciliation } from '../helper/use-placement-channel-reconciliation.hook';
import { PlacementWithSelected } from '../helper/placement.types';
import { toUnifiedPlacementInput } from '../helper/unified-ad-slot-tree.helper';
import {
  canSaveWithPartialPlacements,
  validateRequiredSectionsForPartialSave,
  validateAllSectionsForCompleteSave,
  FormValuesWithInventory,
  FormProgress,
} from '../../helpers/placement-validation.helper';

const FormContainer: React.FC = () => {
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { campaign } = useCampaignDetails();
  const { activeStep, adItemId, handleAdItemRoute } = useCampaignFormQueryHelper();
  const router = useRouter();
  const isSaveAndExit = useRef<boolean>();
  const lastAlertTime = useRef<number>(0);
  const [activeSubForm, setActiveSubForm] = useState('details');

  const handleNavigateNext = () => {
    const stepOrder = ['details', 'budget', 'targeting', 'placement'];
    const currentIndex = stepOrder.indexOf(activeSubForm);

    if (currentIndex < stepOrder.length - 1) {
      const nextStep = stepOrder[currentIndex + 1];
      setActiveSubForm(nextStep);
    }
  };

  const handleAdItemSubmit = async (values: UnifiedAdItemInput) => {
    const transformedPlacements: UnifiedInventoryInput['placements'] =
      (values.inventory?.placements as PlacementWithSelected[])?.map((placement: PlacementWithSelected) =>
        toUnifiedPlacementInput(placement),
      ) || [];

    const transformedValues = {
      ...values,
      inventory: {
        ...values.inventory,
        placements: transformedPlacements,
      },
      context: {
        ...values.context,
        categories: values.context?.categories?.map((category: any) => category.sourceId) || [],
      },
    };

    if (values.audience) {
      transformedValues.audience = values.audience;
    } else {
      delete transformedValues.audience;
    }
    delete (transformedValues as any).audienceUi;
    delete (transformedValues as any).firstPartyCohorts;

    // Check for zero values using the processed budget amounts (already multiplied by 100)
    if (values?.maxBid === 0) {
      delete transformedValues.maxBid;
    }
    if (values?.frequencyCap === 0 || values?.frequencyCap === null || values?.frequencyCap === undefined) {
      transformedValues.frequencyCap = null;
    }
    if (
      values?.frequencyCapDurationDays === 0 ||
      values?.frequencyCapDurationDays === null ||
      values?.frequencyCapDurationDays === undefined
    ) {
      transformedValues.frequencyCapDurationDays = null;
    }
    if (values?.maxAge === 0) {
      delete transformedValues.maxAge;
    }
    if (values?.minAge === 0) {
      delete transformedValues.minAge;
    }
    if (values?.dailyBudget === 0) {
      delete transformedValues.dailyBudget;
    }
    if (typeof values?.platforms === 'string' && values.platforms === 'ALL') {
      transformedValues.platforms = null;
    } else {
      transformedValues.platforms = typeof values?.platforms === 'string' ? [values.platforms] : [];
    }
    if (Array.isArray(values?.devices)) {
      // If empty array, send null; otherwise send the array as-is
      transformedValues.devices = values.devices.length > 0 ? values.devices : null;
    } else {
      transformedValues.devices = null;
    }

    if (Array.isArray(values?.genders)) {
      // If empty array, send null; otherwise send the array as-is
      transformedValues.genders = values.genders.length > 0 ? values.genders : null;
    } else {
      transformedValues.genders = null;
    }
    // Always transform geographies to ensure "United States" is converted to "US"
    if (values.geographies && values.geographies.length > 0) {
      transformedValues.geographies = values.geographies.map(geo => ({
        ...geo,
        country: geo.country === 'United States' ? 'US' : geo.country,
      }));
    }

    const adItem = { ...transformedValues };

    try {
      let response;
      let generatedAdItemId: string;

      if (adItemId) {
        response = await adItemService.updateAdItem({
          id: adItemId,
          adItem: adItem as UnifiedAdItemInput,
        });
        generatedAdItemId = response?.data?.updateUnifiedAdItem?.id as string;
      } else {
        response = await adItemService.createAdItem({
          adItem: {
            ...adItem,
            campaignId: campaign?.id as string,
          } as UnifiedAdItemInput,
        });
        generatedAdItemId = response?.data?.createUnifiedAdItem?.id as string;
      }

      if (generatedAdItemId) {
        showAlert({ title: 'Ad Item Created Successfully !', variant: 'success' });
        if (isSaveAndExit.current) {
          handleAdItemRoute({
            mode: 'save-exit',
            formType: 'ad-item',
            nextAdItemId: generatedAdItemId,
          });
        } else {
          handleAdItemRoute({
            mode: 'save',
            formType: 'ad-item',
            nextAdItemId: generatedAdItemId,
          });
        }
      }
    } catch (error) {
      logger.error(error);
      showAlert({
        title: 'Failed to save Ad Item. Please try again.',
        variant: 'danger',
      });
    }
  };

  return (
    <AdItemFormProvider onSubmit={handleAdItemSubmit as any}>
      {({ ...formikProps }) => {
        const { timeZone } = useAccount();
        const validation = useMultiStepValidation(formikProps.values, campaign, timeZone);
        usePlacementChannelReconciliation(formikProps.values, formikProps.setValues, campaign);

        const handleSubStepClick = async (subStepId: string) => {
          if (subStepId === 'campaign-name') {
            router.push({
              pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT,
              query: {
                campaignId: campaign?.id,
                step: 0,
              },
            });
          }

          if (activeSubForm !== subStepId) {
            const currentValid = await validation.validateForm(
              activeSubForm,
              formikProps.values,
              formikProps.setFieldTouched,
            );

            // If the section becomes valid, allow showing alerts again for this section

            const canNavigate =
              validation.isFormValidated(subStepId) ||
              currentValid ||
              subStepId === activeSubForm ||
              subStepId === 'campaign-name';

            if (!canNavigate) {
              const now = Date.now();
              if (now - lastAlertTime.current > 2000) {
                showAlert({
                  title: `Please complete the ${activeSubForm} section before proceeding`,
                  variant: 'warning',
                });
                lastAlertTime.current = now;
              }
              return;
            }
          }

          setActiveSubForm(subStepId);
        };

        const createStepsConfigWithValidation = () => {
          const baseConfig = OffsiteStepsConfigInitialValue(router.pathname, {
            campaignId: campaign?.id,
          });

          if (baseConfig.steps && baseConfig.steps.length > 0) {
            const currentStep = baseConfig.steps[baseConfig.activeStep];
            if (currentStep && currentStep.subSteps) {
              currentStep.subSteps = currentStep.subSteps.map(subStep => ({
                ...subStep,
                validated: validation.isFormValidated(subStep.key),
              }));
            }
          }
          return baseConfig;
        };

        const progress = validation.getValidationProgress();

        return (
          <OffsiteFormLayout
            pageTitle={campaign?.name ?? 'Untitled'}
            backTitle="Revisit Campaign"
            onBackClick={() =>
              handleAdItemRoute({
                mode: 'back',
                formType: 'ad-item',
              })
            }
            offsiteStepsConfig={createStepsConfigWithValidation()}
            handleSubStepClick={handleSubStepClick}
            getSectionErrors={validation.getSectionErrors}
            ActionComponent={() => {
              const journeyLabels = getSocialCampaignJourneyLabels(activeStep, 'ad-item', false);

              const canSave = canSaveWithPartialPlacements(
                formikProps.values as FormValuesWithInventory,
                progress as FormProgress,
                validation.validatedForms,
              );

              return (
                <>
                  <Button
                    size="small"
                    variant="text-only"
                    label="Discard"
                    onClick={() => {
                      handleAdItemRoute({
                        mode: 'exit',
                        formType: 'ad-item',
                      });
                    }}
                  />

                  <Button
                    size="small"
                    label={journeyLabels.nextButton}
                    disabled={!canSave}
                    type="submit"
                    onClick={async () => {
                      isSaveAndExit.current = false;

                      const validationResult = canSaveWithPartialPlacements(
                        formikProps.values as FormValuesWithInventory,
                        progress as FormProgress,
                        validation.validatedForms,
                      );

                      if (!validationResult) {
                        return;
                      }

                      // Check if this is a partial placement save
                      const hasPartialPlacements = !!(
                        formikProps.values?.inventory?.placements &&
                        Array.isArray(formikProps.values.inventory.placements) &&
                        formikProps.values.inventory.placements.length > 0
                      );

                      if (hasPartialPlacements && progress.completed < 4) {
                        // Validate only critical sections for partial saves
                        const partialValidation = await validateRequiredSectionsForPartialSave(
                          validation,
                          formikProps.values,
                        );

                        if (!partialValidation.isValid) {
                          showAlert({
                            title: partialValidation.errorMessage || 'Validation failed',
                            variant: 'warning',
                          });
                          return;
                        }

                        formikProps.submitForm();
                        return;
                      }

                      // Full validation for complete forms
                      const completeValidation = await validateAllSectionsForCompleteSave(
                        validation,
                        formikProps.values,
                      );

                      if (!completeValidation.isValid) {
                        showAlert({
                          title: completeValidation.errorMessage || 'Please complete all required sections',
                          variant: 'danger',
                        });
                      } else {
                        formikProps.submitForm();
                      }
                    }}
                  />
                </>
              );
            }}
          >
            <SocialAdItemForm
              activeFormSection={activeSubForm}
              validatedForms={validation.validatedForms}
              validationErrors={validation.validationErrors}
              onNavigateNext={handleNavigateNext}
              onSectionValidate={async (section: string) => {
                try {
                  const result = await validation.validateForm(
                    section,
                    formikProps.values,
                    formikProps.setFieldTouched,
                  );
                  return result;
                } catch (error) {
                  console.error('Error in validation:', error);
                  return false;
                }
              }}
              getSectionErrors={validation.getSectionErrors}
            />
          </OffsiteFormLayout>
        );
      }}
    </AdItemFormProvider>
  );
};

const AddSocialAdItem: NextPageWithLayout = () => {
  return <FormContainer />;
};

AddSocialAdItem.getLayout = page => (
  <DataLayout title="Add Unified Ad Item">
    <SocialChannelProvider>
      <CampaignDetailsProvider>
        <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
      </CampaignDetailsProvider>
    </SocialChannelProvider>
  </DataLayout>
);

export default AddSocialAdItem;
