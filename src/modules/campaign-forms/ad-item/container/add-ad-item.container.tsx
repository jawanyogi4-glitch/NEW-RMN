import { Button } from 'shyftlabs-dsl';
import { AdItemInput, AdItemType, Creative, CreativeInput, Product } from 'types';
import { useMemo, useRef } from 'react';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import { NextPageWithLayout } from '@/types/common';
import AdItemService from '@/services/ad-item/ad-item.service';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import { CAMPAIGN_FORM_STEPS, getCampaignJourneyLabels } from '@/modules/campaign/helpers/campaign-navigation.helper';
import CreativeService from '@/services/creative/creative.service';
import { CarterAnalyticsHelper } from '@/common/carter-analytics.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import AdItemFormProvider from '../context/ad-item-form.provider';
import AdItemForm from '../component/ad-item-form.component';
import {
  getAdItemProgressArray,
  getCreativeProgressArray,
  useCampaignFormQueryHelper,
} from '../../helpers/campaign-progress.helper';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { CreativeFormProvider, useCreativeFormContext } from '../../creative/context/creative-form.provider';
import CreativeForm from '../../creative/components/creative-form.component';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { useAutoFillTargeting } from '../context/autofill-targeting.provider';
import { useAdItemFormStatus } from '../context/ad-item-status.provider';
import { getCreativeAutoCompletePayload, validateVideoInput } from '../helper/ad-item-form.helper';

const AddAdItem: NextPageWithLayout = () => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const creativeService = useMemo(() => new CreativeService(), []);
  const { campaign } = useCampaignDetails();
  const { activeStep, adItemId, handleAdItemRoute, handleCreativeRoute } = useCampaignFormQueryHelper();
  const { adItem } = useAdItemDetails();
  const { user } = useUser();
  const isSaveAndExit = useRef<boolean>();
  const isAutoGenerateCreative = useRef<boolean>(false);
  const selectedProducts = useRef<Array<Product>>([]);
  const selectedProductCreativeInput = useRef<Array<any>>([]);

  const handleAdItemSubmit = async (adItemInput: AdItemInput) => {
    try {
      let response;
      let generatedAdItemId: string;
      if (adItemId) {
        response = await adItemService.updateAdItem({ id: adItemId, adItemInput });
        generatedAdItemId = response.data?.updateAdItem?.id as string;
        if (response?.data?.updateAdItem) {
          CarterAnalyticsHelper.createUpdateAdItemEvent(response?.data?.updateAdItem, {
            user_id: user?.email,
            status: 'updated',
          });
        }
      } else {
        response = await adItemService.createAdItem({ adItemInput });
        generatedAdItemId = response.data?.createAdItem?.id as string;
        if (response?.data?.createAdItem) {
          CarterAnalyticsHelper.createUpdateAdItemEvent(response?.data?.createAdItem, {
            user_id: user?.email,
            status: 'created',
          });
        }
      }
      if (adItemId || generatedAdItemId) {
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
              adItemId: adItemId ?? generatedAdItemId,
              productCreativeInput: updatedCreativeData,
            });
            showAlert({ title: 'Ad Item With Creatives Created Successfully !', variant: 'success' });
          } else {
            showAlert({ title: 'Ad Item Created Successfully !', variant: 'success' });
          }
          handleAdItemRoute({ mode: 'save-exit', formType: 'ad-item', nextAdItemId: generatedAdItemId });
        } else {
          handleAdItemRoute({ mode: 'save', formType: 'ad-item', nextAdItemId: generatedAdItemId });
        }
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const handleCreativeSubmit = async (creativeInput: CreativeInput) => {
    try {
      if (creativeInput.adSize === 'VIDEO') {
        const { isValid } = await validateVideoInput(creativeInput);

        if (!isValid) return;
      }

      const creativeResponse = await creativeService.createCreative({ creativeInput });
      const hasSuccessfulCreation = !!creativeResponse.data?.createCreative?.id;

      CarterAnalyticsHelper.createUpdateCreativeEvent(creativeResponse.data?.createCreative as Creative, {
        user_id: user?.email,
        status: 'created',
      });

      if (hasSuccessfulCreation) {
        showAlert({ title: 'Creative Successfully Created!', variant: 'success' });
        handleCreativeRoute({ mode: 'save', formType: 'ad-item' });
      }
    } catch (error) {
      logger.error(error);
    }
  };

  if (activeStep === 1) {
    return (
      <CreativeFormProvider onSubmit={handleCreativeSubmit}>
        {({ values, dirty }) => (
          <FormLayout
            pageTitle={campaign?.name ?? 'Untitled'}
            backTitle={`Edit Ad Item`}
            onBackClick={() => {
              handleCreativeRoute({ mode: 'back', formType: 'ad-item' });
            }}
            stepsConfig={{
              activeStep,
              steps: CAMPAIGN_FORM_STEPS.AD_ITEM,
            }}
            progressConfigs={getCreativeProgressArray({
              campaign,
              adItem,
              creative: values,
            })}
            layoutRef={useCreativeFormContext().layoutRef}
            ActionComponent={() => (
              <>
                <Button
                  size="small"
                  variant="text-only"
                  label="Discard"
                  onClick={() => handleCreativeRoute({ mode: 'exit', formType: 'ad-item' })}
                />
                <Button
                  size="small"
                  label="Submit Changes"
                  disabled={!dirty}
                  type="submit"
                  data-testid="aditem-submit-button"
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

  return (
    <AdItemFormProvider onSubmit={handleAdItemSubmit}>
      {({ values, dirty }) => {
        return (
          <FormLayout
            pageTitle={campaign?.name ?? 'Untitled'}
            backTitle="Campaign Details"
            layoutRef={useAdItemFormStatus().layoutRef}
            onBackClick={() => handleAdItemRoute({ mode: 'back', formType: 'ad-item' })}
            stepsConfig={{
              activeStep,
              steps: CAMPAIGN_FORM_STEPS.AD_ITEM,
            }}
            progressConfigs={getAdItemProgressArray({ campaign, adItem: values })}
            adItemEstimateData={!adItemId ? values : undefined}
            ActionComponent={() => {
              const {
                targetingState: { autoGenerateCreative, products, productCreativeInput },
              } = useAutoFillTargeting();
              const journeyLabels = getCampaignJourneyLabels(activeStep, 'ad-item', {
                isAutoGenerateCreative: !!autoGenerateCreative,
              });
              return (
                <>
                  <Button
                    size="small"
                    variant="text-only"
                    label="Discard"
                    onClick={() => {
                      handleAdItemRoute({ mode: 'exit', formType: 'ad-item' });
                    }}
                  />
                  {(activeStep === 0 || autoGenerateCreative) && (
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
                  )}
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
};

AddAdItem.getLayout = page => (
  <DataLayout title="Add Ad Item">
    <CampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </CampaignDetailsProvider>
  </DataLayout>
);

export default AddAdItem;
