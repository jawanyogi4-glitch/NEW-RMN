import { Button } from 'carter-dsl';
import { UnifiedAdItemInput, UnifiedInventoryInput } from 'types';
import { useRouter } from 'next/router';
import { useMemo, useState, useRef } from 'react';
import useAccount from '@/contexts/account/account-data.hook';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { NextPageWithLayout } from '@/types/common';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { getSocialCampaignJourneyLabels } from '@/modules/campaign/helpers/campaign-navigation.helper';
import ROUTES from '@/common/routes';
import SocialChannelProvider from '@/contexts/social-channels/social-channels.provider';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { DateTimeType } from '@/lib/date-time-parser';
import {
  ConfirmFlightDateChangeModal,
  haveDatesChanged,
  isAlreadyInMediaPlan,
} from '@/modules/social-campaign-forms/common/unified-edit-confirm';
import AdItemFormProvider from '../context/ad-item-form.provider';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import SocialAdItemForm from '../components/unified-ad-item-form/ad-item-form.component';
import { useMultiStepValidation } from '../helper/use-multi-step-form.hook';
import { usePlacementChannelReconciliation } from '../helper/use-placement-channel-reconciliation.hook';
import { PlacementWithSelected } from '../helper/placement.types';
import { toUnifiedPlacementInput } from '../helper/unified-ad-slot-tree.helper';
import { useCampaignFormQueryHelper } from '../../campaign/helper/campaign-progress.helper';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import {
  canSaveWithPartialPlacements,
  validateRequiredSectionsForPartialSave,
  validateAllSectionsForCompleteSave,
  FormValuesWithInventory,
  FormProgress,
} from '../../helpers/placement-validation.helper';

const EditAdItem: NextPageWithLayout = () => {
  const router = useRouter();
  const { campaign } = useCampaignDetails();
  const { adItem, refetchAdItem } = useAdItemDetails();
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { handleAdItemRoute, activeStep } = useCampaignFormQueryHelper();
  const { timeZone: accountTimeZone } = useAccount();
  const adItemId = router.query.adItemId;
  const campaignId = router.query.campaignId;
  const [showFlightDateModal, setShowFlightDateModal] = useState(false);
  const [pendingAdItemInput, setPendingAdItemInput] = useState<UnifiedAdItemInput | null>(null);
  const [isConfirmingDates, setIsConfirmingDates] = useState(false);

  const persistAdItem = async (adItemInput: UnifiedAdItemInput) => {
    const { ...adItemPayload } = adItemInput;

    const transformedPlacements: UnifiedInventoryInput['placements'] =
      (adItemInput.inventory?.placements as PlacementWithSelected[])?.map((placement: PlacementWithSelected) =>
        toUnifiedPlacementInput(placement),
      ) || [];

    const updateValues: UnifiedAdItemInput = {
      ...adItemPayload,
      campaignId: campaignId as string,
      adAccounts:
        adItemPayload.adAccounts?.map((adAccount: any) => ({
          dspCode: adAccount.dspCode,
          adAccount: adAccount.adAccount,
          seatId: adAccount.seatId,
        })) || [],
      inventory: {
        ...adItemPayload.inventory,
        placements: transformedPlacements,
      },
      context: {
        ...adItemPayload.context,
        categories: adItemPayload.context?.categories?.map((category: any) => category.sourceId) || [],
      },
    };

    // Check for zero values using the processed budget amounts (already multiplied by 100)
    if (adItemInput?.maxBid === 0) {
      delete updateValues.maxBid;
    }
    if (
      adItemInput?.frequencyCap === 0 ||
      adItemInput?.frequencyCap === null ||
      adItemInput?.frequencyCap === undefined
    ) {
      updateValues.frequencyCap = null;
    }
    if (
      adItemInput?.frequencyCapDurationDays === 0 ||
      adItemInput?.frequencyCapDurationDays === null ||
      adItemInput?.frequencyCapDurationDays === undefined
    ) {
      updateValues.frequencyCapDurationDays = null;
    }
    if (adItemInput?.maxAge === 0) {
      delete updateValues.maxAge;
    }
    if (adItemInput?.minAge === 0) {
      delete updateValues.minAge;
    }
    if (adItemInput?.dailyBudget === 0) {
      delete updateValues.dailyBudget;
    }

    if (adItemInput.audience) {
      updateValues.audience = adItemInput.audience;
    } else {
      delete updateValues.audience;
    }
    delete (updateValues as any).audienceUi;
    delete (updateValues as any).firstPartyCohorts;

    if (typeof adItemInput?.platforms === 'string' && adItemInput.platforms === 'ALL') {
      updateValues.platforms = null;
    } else {
      updateValues.platforms = typeof adItemInput?.platforms === 'string' ? [adItemInput.platforms] : [];
    }
    if (Array.isArray(adItemInput?.devices)) {
      // Filter out 'ALL' and send only the actual device values
      updateValues.devices = adItemInput.devices.filter(d => d !== 'ALL');
    } else if (typeof adItemInput?.devices === 'string' && adItemInput.devices === 'ALL') {
      updateValues.devices = null;
    } else {
      updateValues.devices = typeof adItemInput?.devices === 'string' ? [adItemInput.devices] : [];
    }

    if (Array.isArray(adItemInput?.genders)) {
      updateValues.genders = adItemInput.genders.length > 0 ? adItemInput.genders : null;
    } else {
      updateValues.genders = null;
    }

    try {
      const response = await adItemService.updateAdItem({
        id: adItemId as string,
        adItem: updateValues,
      });
      if (response?.data?.updateUnifiedAdItem?.id) {
        if (refetchAdItem) {
          await refetchAdItem();
        }
        showAlert({ title: 'Unified Ad Item Updated Successfully !', variant: 'success' });
        router.back();
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const handleOnSubmit = async (adItemInput: UnifiedAdItemInput) => {
    const datesChanged = haveDatesChanged(
      adItemInput.startDate,
      adItemInput.endDate,
      adItem?.startDate,
      adItem?.endDate,
    );
    if (datesChanged && isAlreadyInMediaPlan(adItem?.status)) {
      setPendingAdItemInput(adItemInput);
      setShowFlightDateModal(true);
      return;
    }
    await persistAdItem(adItemInput);
  };

  const handleFlightDateConfirm = async (payload: { startDate: DateTimeType; endDate: DateTimeType }) => {
    if (!pendingAdItemInput) return;
    setIsConfirmingDates(true);
    try {
      await persistAdItem({
        ...pendingAdItemInput,
        startDate: DateUtils.getStartDateInUTC(payload.startDate, accountTimeZone),
        endDate: DateUtils.getEndDateInUTC(payload.endDate, accountTimeZone),
      });
      setShowFlightDateModal(false);
      setPendingAdItemInput(null);
    } finally {
      setIsConfirmingDates(false);
    }
  };

  const [activeSubForm, setActiveSubForm] = useState('details');
  const lastAlertTime = useRef<number>(0);

  const handleNavigateNext = () => {
    const stepOrder = ['details', 'budget', 'targeting', 'placement'];
    const currentIndex = stepOrder.indexOf(activeSubForm);

    if (currentIndex < stepOrder.length - 1) {
      const nextStep = stepOrder[currentIndex + 1];
      setActiveSubForm(nextStep);
    }
  };

  return (
    <AdItemFormProvider onSubmit={handleOnSubmit}>
      {({ ...formikProps }) => {
        const { timeZone } = useAccount();
        const validation = useMultiStepValidation(formikProps.values, campaign, timeZone);
        usePlacementChannelReconciliation(formikProps.values, formikProps.setValues, campaign);

        const handleSubStepClick = async (subStepId: string) => {
          const currentConfig = OffsiteStepsConfigInitialValue(router.pathname, {
            campaignId: campaign?.id,
            adItemId: adItemId as string,
            creativeId: router?.query?.creativeId as string,
            step: router?.query?.step as string,
          });

          const isSubStepDisabled = currentConfig.steps
            .flatMap(step => step.subSteps || [])
            .find(subStep => subStep.key === subStepId)?.disabled;

          if (isSubStepDisabled) {
            return;
          }
          if (subStepId === 'campaign-name') {
            router.push({
              pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT,
              query: {
                campaignId: campaign?.id,
                adItemId: router?.query?.adItemId,
                step: 0,
              },
            });
          }
          if (subStepId === 'creative-details') {
            router.push({
              pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE,
              query: {
                campaignId: campaign?.id,
                adItemId: adItemId as string,
                step: 2,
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

            // Allow navigation to validated forms or next immediate step
            const canNavigate = validation.isFormValidated(subStepId) || currentValid || subStepId === activeSubForm;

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

        const progress = validation.getValidationProgress();
        // const canSubmit = validation.validateAllForms;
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
            offsiteStepsConfig={OffsiteStepsConfigInitialValue(router.pathname, {
              campaignId: campaign?.id,
              adItemId: adItemId as string,
              creativeId: router?.query?.creativeId as string,
              step: router?.query?.step as string,
            })}
            handleSubStepClick={handleSubStepClick}
            getSectionErrors={validation.getSectionErrors}
            ActionComponent={() => {
              const journeyLabels = getSocialCampaignJourneyLabels(activeStep, 'ad-item', true);

              const canSave = canSaveWithPartialPlacements(
                formikProps.values as FormValuesWithInventory,
                progress as FormProgress,
                validation.validatedForms,
              );

              return (
                <>
                  <Button
                    size="small"
                    variant="tertiary"
                    onClick={() => {
                      handleAdItemRoute({
                        mode: 'exit',
                        formType: 'ad-item',
                      });
                    }}
                  >
                    Discard
                  </Button>

                  <Button
                    size="small"
                    disabled={!canSave}
                    type="submit"
                    onClick={async () => {
                      if (
                        Object.keys(formikProps.errors).length > 0 &&
                        Object.values(formikProps.errors).some(error => error !== undefined)
                      ) {
                        showAlert({
                          title: Object.values(formikProps.errors)
                            .filter(error => error !== undefined)
                            .join(', '),
                          variant: 'danger',
                        });
                      }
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
                  >
                    {journeyLabels.nextButton}
                  </Button>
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
            <ConfirmFlightDateChangeModal
              open={showFlightDateModal}
              adItemName={adItem?.name ?? undefined}
              previousStartDate={adItem?.startDate}
              previousEndDate={adItem?.endDate}
              initialStartDate={formikProps.values.startDate}
              initialEndDate={formikProps.values.endDate}
              campaignStartDate={campaign?.startDate}
              campaignEndDate={campaign?.endDate}
              onCancel={() => {
                setShowFlightDateModal(false);
                setPendingAdItemInput(null);
              }}
              onConfirm={handleFlightDateConfirm}
              isConfirming={isConfirmingDates}
            />
          </OffsiteFormLayout>
        );
      }}
    </AdItemFormProvider>
  );
};

EditAdItem.getLayout = page => (
  <DataLayout title="Edit Unified Ad Item">
    <SocialChannelProvider>
      <CampaignDetailsProvider>
        <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
      </CampaignDetailsProvider>
    </SocialChannelProvider>
  </DataLayout>
);

export default EditAdItem;
