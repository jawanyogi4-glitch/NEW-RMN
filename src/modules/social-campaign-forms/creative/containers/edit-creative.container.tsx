import { useCallback, useMemo } from 'react';
import isEqual from 'lodash/isEqual';
import useSWR from 'swr';
import { UnifiedCreativeInput } from 'types';
import router, { useRouter } from 'next/router';
import { Button } from 'carter-dsl';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { NextPageWithLayout } from '@/types/common';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import ROUTES from '@/common/routes';
import {
  diffCreativePlacementChanges,
  isAlreadyInMediaPlan,
  usePlacementEditConfirm,
} from '@/modules/social-campaign-forms/common/unified-edit-confirm';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { sanitizePlacementAssetsForGraphQL } from '../../helpers/unified-creative-form.helper';
import { UnifiedCreativeFormInput } from '../../helpers/creative-form-type';
import { CreativeFormProvider } from '../context/creative-form.provider';
import UnifiedCreativeForm from '../components/unified-creative-form/unified-creative-form.component';
import { useSocialCreativeData } from '../hooks/useSocialCreativeData.hook';
import { useUnifiedDisplayPlacements } from '../helpers/unified-display-ad.helper';

const EditSocialCreativeContainer: NextPageWithLayout = () => {
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const { query } = useRouter();
  const creativeId = query?.creativeId as string | undefined;
  const { adItem } = useAdItemDetails();
  const { confirmSubmitPlacementChanges, PlacementConfirmModals } = usePlacementEditConfirm();

  const { data: creativeData } = useSWR(
    creativeId ? { key: 'creative-status-for-edit-confirm', id: creativeId } : null,
    () => creativeService.getUnifiedCreativeById({ id: creativeId! }, { silent: true }),
  );

  const placementConfirmEnabled = isAlreadyInMediaPlan(creativeData?.status);
  const { socialPlacements } = useSocialCreativeData({ adItem, adType: adItem?.adType });
  const { channelGroups } = useUnifiedDisplayPlacements({
    channels: socialPlacements?.channels,
    adItem,
    isEditMode: true,
  });

  const handleFormSubmit = async (creative: UnifiedCreativeInput) => {
    try {
      const { placementAssets, ...creativeRest } = creative;
      const isNativeCardsMode = (creative.nativeCards ?? []).some(card => Boolean(card?.nativeCardConfig));
      const creativePayload = {
        ...creativeRest,
        placementAssets: sanitizePlacementAssetsForGraphQL(placementAssets),
      };
      const creativeResponse = isNativeCardsMode
        ? await creativeService.updateNativeUnifiedCreative({
            id: query?.creativeId as string,
            creative: creativePayload,
          })
        : await creativeService.updateUnifiedCreative({
            id: query?.creativeId as string,
            creative: creativePayload,
          });
      const hasSuccessfulCreation = creativeResponse?.id;

      if (hasSuccessfulCreation) {
        showAlert({ title: 'Creative Successfully Updated !', variant: 'success' });
        router.back();
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const beforeSubmit = useCallback(
    async (values: UnifiedCreativeFormInput, initialValues: UnifiedCreativeFormInput) => {
      if (!placementConfirmEnabled) {
        return true;
      }

      const { added, removed } = diffCreativePlacementChanges(
        initialValues.placementAssets,
        values.placementAssets,
        channelGroups,
      );

      if (!added.length && !removed.length) {
        return true;
      }

      return confirmSubmitPlacementChanges({ added, removed });
    },
    [channelGroups, confirmSubmitPlacementChanges, placementConfirmEnabled],
  );

  const handleSubStepClick = (subStepId: string) => {
    const currentConfig = OffsiteStepsConfigInitialValue(router.pathname, {
      campaignId: adItem?.campaignId as string,
      adItemId: adItem?.id as string,
      creativeId: router?.query?.creativeId as string,
      step: router.query.step as string,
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
          campaignId: adItem?.campaignId,
          adItemId: adItem?.id,
          creativeId: query?.creativeId,
        },
      });
    } else if (
      subStepId === 'details' ||
      subStepId === 'placement' ||
      subStepId === 'budget' ||
      subStepId === 'targeting'
    ) {
      router.push({
        pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT,
        query: {
          campaignId: adItem?.campaignId,
          adItemId: adItem?.id,
          creativeId: query?.creativeId,
        },
      });
    }
  };

  return (
    <CreativeFormProvider onSubmit={handleFormSubmit} beforeSubmit={beforeSubmit}>
      {({ isValid, values, initialValues }) => {
        const { generatePlacements: _v, ...restValues } = values as any;
        const { generatePlacements: _i, ...restInitial } = initialValues as any;
        const isFormDirty = !isEqual(restValues, restInitial);
        return (
          <>
            <OffsiteFormLayout
              backTitle="Edit Creative"
              offsiteStepsConfig={OffsiteStepsConfigInitialValue(router.pathname, {
                campaignId: adItem?.campaignId as string,
                adItemId: adItem?.id as string,
                creativeId: query?.creativeId as string,
                step: router.query.step as string,
              })}
              pageTitle={adItem?.campaignName ?? ''}
              handleSubStepClick={handleSubStepClick}
              ActionComponent={() => (
                <>
                  <Button
                    size="small"
                    variant="tertiary"
                    onClick={() => {
                      router.back();
                    }}
                  >
                    Discard
                  </Button>
                  <Button size="small" disabled={!isValid || !isFormDirty} type="submit">
                    Submit Changes
                  </Button>
                </>
              )}
            >
              <UnifiedCreativeForm />
            </OffsiteFormLayout>
            {PlacementConfirmModals}
          </>
        );
      }}
    </CreativeFormProvider>
  );
};

EditSocialCreativeContainer.getLayout = page => (
  <DataLayout title="Edit Creative">
    <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
  </DataLayout>
);

export default EditSocialCreativeContainer;
