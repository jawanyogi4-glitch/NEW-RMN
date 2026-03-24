import React, { useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import { Button } from 'shyftlabs-dsl';
import { AdItemInput, AdItemType, Campaign, CampaignInput, Creative, CreativeInput, Product } from 'types';
import { NextPageWithLayout } from '@/types/common';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import { CAMPAIGN_FORM_STEPS, getCampaignJourneyLabels } from '@/modules/campaign/helpers/campaign-navigation.helper';
import {
  getAdItemProgressArray,
  getCampaignProgressArray,
  getCreativeProgressArray,
  useCampaignFormQueryHelper,
} from '@/modules/campaign-forms/helpers/campaign-progress.helper';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import CampaignService from '@/services/campaign/campaign.service';
import { CarterAnalyticsHelper } from '@/common/carter-analytics.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import CreativeService from '@/services/creative/creative.service';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import ROUTES from '@/common/routes';
import CampaignForm from '../components/campaign-form.component';
import AdItemFormProvider from '../../ad-item/context/ad-item-form.provider';
import AdItemForm from '../../ad-item/component/ad-item-form.component';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { CreativeFormProvider, useCreativeFormContext } from '../../creative/context/creative-form.provider';
import CreativeForm from '../../creative/components/creative-form.component';
import { CampaignFormInput } from '../../helpers/campaign-form.type';
import { CampaignFormProvider } from '../context/campaign-form.provider';
import { AdItemFormInput } from '../../ad-item/helper/ad-item-form-types';
import { useAutoFillTargeting } from '../../ad-item/context/autofill-targeting.provider';
import { getCreativeAutoCompletePayload } from '../../ad-item/helper/ad-item-form.helper';
import { useAdItemFormStatus } from '../../ad-item/context/ad-item-status.provider';

const CreateCampaign: NextPageWithLayout = () => {
  const campaignService = useMemo(() => new CampaignService(), []);
  const adItemService = useMemo(() => new AdItemService(), []);
  const creativeService = useMemo(() => new CreativeService(), []);
  const { user } = useUser();
  const { campaignId, adItemId, activeStep, handleCampaignRoute, handleAdItemRoute, handleCreativeRoute } =
    useCampaignFormQueryHelper();
  const { campaign } = useCampaignDetails();
  const { adItem } = useAdItemDetails();
  const isAutoGenerateCreative = useRef<boolean>(false);
  const selectedProducts = useRef<Array<Product>>([]);
  const selectedProductCreativeInput = useRef<Array<any>>([]);
  const isSaveAndExit = useRef<boolean>();
  const router = useRouter();

  const getEnabledSteps = useCallback(() => {
    const enabledSteps = [];

    if (campaignId || activeStep === 0) {
      enabledSteps.push(0);
    }

    if (campaignId || activeStep === 1) {
      enabledSteps.push(1);
    }

    if ((campaignId && adItemId) || activeStep === 2) {
      enabledSteps.push(2);
    }

    return enabledSteps;
  }, [campaignId, adItemId, activeStep]);

  const handleStepClick = (stepIndex: number) => {
    if (stepIndex === activeStep) {
      return;
    }

    const basePath = ROUTES.CAMPAIGN.ADD;
    const _campaignId = campaignId || campaign?.id || '';

    const _query: { campaignId: string; step: number; adItemId?: string } = {
      campaignId: _campaignId,
      step: 0,
    };
    if (adItemId) {
      _query.adItemId = adItemId;
    }

    if (stepIndex === 0 && _campaignId) {
      router.replace({
        pathname: basePath,
        query: _query,
      });
    } else if (stepIndex === 1 && _campaignId) {
      if (activeStep === 0) {
        if (adItemId) {
          router.replace({
            pathname: basePath,
            query: {
              ..._query,
              step: 1,
            },
          });
        } else {
          handleCampaignRoute({
            mode: 'save',
            nextId: _campaignId,
          });
        }
      } else if (activeStep === 2) {
        router.replace({
          pathname: basePath,
          query: {
            ..._query,
            step: 1,
          },
        });
      }
    } else if (stepIndex === 2 && _campaignId && adItemId) {
      if (activeStep === 0) {
        router.replace({
          pathname: basePath,
          query: {
            ..._query,
            step: 2,
          },
        });
      } else if (activeStep === 1) {
        handleAdItemRoute({ mode: 'save', formType: 'campaign', nextAdItemId: adItemId });
      }
    }
  };

  const handleCampaignSubmit = async (campaign: CampaignInput) => {
    const shouldExit = isSaveAndExit.current;
    let nextCampaignId;
    if (campaignId) {
      const response = await campaignService.updateCampaign({
        id: campaignId,
        campaign,
      });
      nextCampaignId = response.data?.updateCampaign?.id as string;
      CarterAnalyticsHelper.createUpdateCampaignEvent(response.data?.updateCampaign as Campaign, {
        user_id: user?.email,
        status: 'updated',
      });
    } else {
      const response = await campaignService.createCampaign({
        campaign,
      });
      nextCampaignId = response.data?.createCampaign?.id as string;
      CarterAnalyticsHelper.createUpdateCampaignEvent(response.data?.createCampaign as Campaign, {
        user_id: user?.email,
        status: 'created',
      });
    }
    if (shouldExit) {
      handleCampaignRoute({ mode: 'save-exit', nextId: nextCampaignId });
    } else {
      handleCampaignRoute({ mode: 'save', nextId: nextCampaignId });
    }
  };

  const handleCampaignReset = (campaign: CampaignFormInput) => {
    CarterAnalyticsHelper.resetCampaignEvent(campaign, { user_id: user?.email });
    handleCampaignRoute({ mode: 'exit' });
  };

  const handleAdItemSubmit = async (adItemInput: AdItemInput) => {
    try {
      let generatedAdItemId: string;
      if (adItemId) {
        const response = await adItemService.updateAdItem({ id: adItemId, adItemInput });
        generatedAdItemId = response.data?.updateAdItem?.id as string;
        if (response?.data?.updateAdItem) {
          CarterAnalyticsHelper.createUpdateAdItemEvent(response?.data?.updateAdItem, {
            user_id: user?.email,
            status: 'updated',
          });
        }
      } else {
        const response = await adItemService.createAdItem({ adItemInput });
        generatedAdItemId = response.data?.createAdItem?.id as string;
        if (response?.data?.createAdItem) {
          CarterAnalyticsHelper.createUpdateAdItemEvent(response.data?.createAdItem, {
            user_id: user?.email,
            status: 'created',
          });
        }
      }
      if (generatedAdItemId) {
        if (isSaveAndExit.current) {
          if (
            (isAutoGenerateCreative.current &&
              adItemInput.type === AdItemType.Product &&
              selectedProducts.current.length > 0) ||
            selectedProductCreativeInput.current.length > 0
          ) {
            let updatedCreativeData = [];
            if (selectedProductCreativeInput.current.length === 0) {
              const creativeData = [...selectedProducts.current];
              updatedCreativeData = creativeData.map(item => {
                return getCreativeAutoCompletePayload({
                  adItem: adItemInput,
                  product: item,
                });
              });
            } else {
              const creativeData = [...selectedProductCreativeInput.current];
              updatedCreativeData = creativeData.map(data => {
                return {
                  ...data,
                  isTargetingSystemGenerated: true,
                  pageCategories: data.pageCategories.map((data: { sourceId: string }) => data.sourceId),
                  pageCategoriesExact: data.pageCategoriesExact.map((data: { sourceId: string }) => data.sourceId),
                };
              });
            }
            creativeService.createBulkCreative({
              adItemId: generatedAdItemId,
              productCreativeInput: updatedCreativeData,
            });
            showAlert({ title: 'Ad Item With Creatives Created Successfully !', variant: 'success' });
          } else {
            showAlert({ title: 'Ad Item Created Successfully !', variant: 'success' });
          }
          handleAdItemRoute({ mode: 'save-exit', formType: 'campaign', nextAdItemId: generatedAdItemId });
        } else {
          handleAdItemRoute({ mode: 'save', formType: 'campaign', nextAdItemId: generatedAdItemId });
        }
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const handleAdItemReset = (adItem: AdItemFormInput) => {
    handleAdItemRoute({ mode: 'exit', formType: 'campaign' });
    CarterAnalyticsHelper.resetAdItemEvent(adItem, { user_id: user?.email, campaign_id: campaign?.id });
  };

  const handleCreativeSubmit = async (creativeInput: CreativeInput) => {
    try {
      const creativeResponse = await creativeService.createCreative({ creativeInput });

      const hasSuccessfulCreation = !!creativeResponse.data?.createCreative?.id;

      CarterAnalyticsHelper.createUpdateCreativeEvent(creativeResponse.data?.createCreative as Creative, {
        user_id: user?.email,
        status: 'created',
      });

      if (hasSuccessfulCreation) {
        showAlert({ title: 'Creative Successfully Created !', variant: 'success' });
        handleCreativeRoute({ mode: 'save', formType: 'campaign' });
      }
    } catch (error) {
      logger.error(error);
    }
  };

  if (activeStep === 2) {
    return (
      <CreativeFormProvider onSubmit={handleCreativeSubmit}>
        {({ values, dirty }) => (
          <FormLayout
            pageTitle={campaign?.name ?? 'Untitled'}
            backTitle={`Edit Ad Item`}
            onBackClick={() => handleCreativeRoute({ mode: 'back', formType: 'campaign' })}
            stepsConfig={{
              activeStep,
              steps: CAMPAIGN_FORM_STEPS.CAMPAIGN,
              onStepClick: handleStepClick,
              enabledSteps: getEnabledSteps(),
            }}
            layoutRef={useCreativeFormContext().layoutRef}
            progressConfigs={getCreativeProgressArray({
              campaign,
              adItem,
              creative: values,
            })}
            ActionComponent={() => (
              <>
                <Button
                  size="small"
                  variant="text-only"
                  label="Discard"
                  onClick={() => handleCreativeRoute({ mode: 'exit', formType: 'campaign' })}
                />
                <Button
                  size="small"
                  label="Submit Changes"
                  disabled={!dirty}
                  type="submit"
                  data-testid="campaign-submit-button"
                />
              </>
            )}
          >
            <CreativeForm />
          </FormLayout>
        )}
      </CreativeFormProvider>
    );
  }

  if (activeStep === 1) {
    return (
      <AdItemFormProvider onSubmit={handleAdItemSubmit}>
        {({ values, dirty }) => {
          return (
            <FormLayout
              pageTitle={campaign?.name ?? 'Untitled'}
              backTitle="Campaign Details"
              layoutRef={useAdItemFormStatus().layoutRef}
              onBackClick={() => handleAdItemRoute({ mode: 'back', formType: 'campaign' })}
              stepsConfig={{
                activeStep,
                steps: CAMPAIGN_FORM_STEPS.CAMPAIGN,
                onStepClick: handleStepClick,
                enabledSteps: getEnabledSteps(),
              }}
              progressConfigs={getAdItemProgressArray({ campaign, adItem: values })}
              adItemEstimateData={!adItemId ? values : undefined}
              ActionComponent={() => {
                const {
                  targetingState: { autoGenerateCreative, products, productCreativeInput },
                } = useAutoFillTargeting();
                const journeyLabels = getCampaignJourneyLabels(activeStep, 'campaign', {
                  isAutoGenerateCreative: !!autoGenerateCreative,
                });
                return (
                  <>
                    <Button
                      size="small"
                      variant="text-only"
                      label="Discard"
                      onClick={() => handleAdItemReset(values)}
                    />
                    <Button
                      label={journeyLabels.saveButton}
                      variant="tertiary"
                      size="small"
                      type="submit"
                      disabled={!dirty}
                      onClick={() => {
                        isAutoGenerateCreative.current = !!autoGenerateCreative;
                        selectedProducts.current = products ?? [];
                        selectedProductCreativeInput.current = productCreativeInput ?? [];
                        isSaveAndExit.current = true;
                      }}
                    />
                    {!autoGenerateCreative && (
                      <Button
                        size="small"
                        label={journeyLabels.nextButton}
                        disabled={!dirty}
                        type="submit"
                        onClick={() => {
                          isSaveAndExit.current = false;
                        }}
                      />
                    )}
                  </>
                );
              }}
            >
              <AdItemForm />
            </FormLayout>
          );
        }}
      </AdItemFormProvider>
    );
  }

  const campaignBtnLabels = getCampaignJourneyLabels(activeStep, 'campaign');

  return (
    <CampaignFormProvider onSubmit={handleCampaignSubmit}>
      {({ values, dirty }) => (
        <FormLayout
          pageTitle={values.name}
          backTitle="Add New Campaign"
          onBackClick={() => handleCampaignRoute({ mode: 'back' })}
          progressConfigs={getCampaignProgressArray({ campaign: values })}
          stepsConfig={{
            steps: CAMPAIGN_FORM_STEPS.CAMPAIGN,
            activeStep,
            onStepClick: handleStepClick,
            enabledSteps: getEnabledSteps(),
          }}
          ActionComponent={() => (
            <>
              <Button size="small" variant="text-only" label="Discard" onClick={() => handleCampaignReset(values)} />
              <Button
                size="small"
                variant="tertiary"
                label={campaignBtnLabels.saveButton}
                disabled={!dirty}
                type="submit"
                onClick={() => {
                  isSaveAndExit.current = true;
                }}
              />
              <Button
                size="small"
                label={campaignBtnLabels.nextButton}
                disabled={!dirty}
                type="submit"
                onClick={() => {
                  isSaveAndExit.current = false;
                }}
                data-testid={
                  campaignBtnLabels.nextButton === 'Save & Next - Add Ad Item'
                    ? 'campaign-next-aditem-button'
                    : undefined
                }
              />
            </>
          )}
        >
          <CampaignForm />
        </FormLayout>
      )}
    </CampaignFormProvider>
  );
};

CreateCampaign.getLayout = page => (
  <DataLayout title="Create Campaign">
    <CampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </CampaignDetailsProvider>
  </DataLayout>
);

export default CreateCampaign;
