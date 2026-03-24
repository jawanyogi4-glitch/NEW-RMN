import { useMemo } from 'react';
import { UnifiedCreativeInput } from 'types';
import router, { useRouter } from 'next/router';
import { Button } from 'shyftlabs-dsl';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { NextPageWithLayout } from '@/types/common';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import ROUTES from '@/common/routes';
import CampaignDetailsProvider from '../../contexts/campaign-details.provider';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { CreativeFormProvider } from '../context/creative-form.provider';
import SocialCreativeForm from '../components/forms/social-creative-form.component';

const EditSocialCreativeContainer: NextPageWithLayout = () => {
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const { query } = useRouter();
  const { adItem } = useAdItemDetails();

  const handleFormSubmit = async (creative: UnifiedCreativeInput) => {
    try {
      const { carouselCards } = creative;
      const updatedCarouselCards = carouselCards?.map(item => {
        return {
          description: item?.description,
          destinationUrl: item?.destinationUrl,
          callToAction: item?.callToAction,
          displayOrder: item?.displayOrder,
          headline: item?.headline,
        };
      });
      const creativeResponse = await creativeService.updateUnifiedCreative({
        id: query?.creativeId as string,
        creative: {
          ...creative,
          carouselCards: updatedCarouselCards,
        },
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
    <CreativeFormProvider onSubmit={handleFormSubmit}>
      {({ isValid, dirty }) => (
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
                variant="text-only"
                label="Discard"
                onClick={() => {
                  router.back();
                }}
              />
              <Button size="small" label="Submit Changes" disabled={!isValid || !dirty} type="submit" />
            </>
          )}
        >
          <SocialCreativeForm />
        </OffsiteFormLayout>
      )}
    </CreativeFormProvider>
  );
};

EditSocialCreativeContainer.getLayout = page => (
  <DataLayout title="Edit Creative">
    <CampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </CampaignDetailsProvider>
  </DataLayout>
);

export default EditSocialCreativeContainer;
