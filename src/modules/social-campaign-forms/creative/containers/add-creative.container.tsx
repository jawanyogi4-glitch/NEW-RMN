import { useMemo } from 'react';
import { UnifiedCreativeInput } from 'types';
import { useRouter } from 'next/router';
import { Button } from 'shyftlabs-dsl';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import ROUTES from '@/common/routes';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';
import AdItemDetailsProvider from '../../contexts/ad-item-details.provider';
import { sanitizePlacementAssetsForGraphQL } from '../../helpers/unified-creative-form.helper';
import { CreativeFormProvider } from '../context/creative-form.provider';
// import SocialCreativeForm from '../components/forms/social-creative-form.component';
import SocialCampaignDetailsProvider from '../../contexts/campaign-details.provider';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import UnifiedCreativeForm from '../components/unified-creative-form/unified-creative-form.component';

const AddSocialCreativeContainer: NextPageWithLayout = () => {
  const socialCreativeService = useMemo(() => new UnifiedCreativeService(), []);
  const { campaign } = useCampaignDetails();
  const { adItem } = useAdItemDetails();
  const router = useRouter();

  const handleFormSubmit = async (values: UnifiedCreativeInput) => {
    try {
      // Route Native creatives that use the cards-config flow through the dedicated mutation
      // (it returns `nativeCardConfig` in the selection set so we can round-trip on edit).
      const isNativeCardsMode = (values.nativeCards ?? []).some(card => Boolean(card?.nativeCardConfig));
      const creativePayload = {
        ...values,
        placementAssets: sanitizePlacementAssetsForGraphQL(values.placementAssets),
      };
      const creativeResponse = isNativeCardsMode
        ? await socialCreativeService.createNativeUnifiedCreative({ creative: creativePayload })
        : await socialCreativeService.createUnifiedCreative({ creative: creativePayload });

      const hasSuccessfulCreation = creativeResponse?.id;

      if (hasSuccessfulCreation) {
        showAlert({ title: 'Creative Successfully Created !', variant: 'success', testId: 'creative-success-message' });

        const isJourneyMode = router.query.step !== undefined;

        if (isJourneyMode) {
          router.push({
            pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaign?.id}`,
          });
        } else {
          router.push({
            pathname: `${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${adItem?.id}`,
          });
        }
      }
    } catch (error) {
      logger.error(error);
      showAlert({
        title: 'Error Creating Creative',
        variant: 'danger',
      });
    }
  };

  const handleSubStepClick = (subStepId: string) => {
    if (subStepId === 'campaign-name') {
      router.push({
        pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT,
        query: {
          campaignId: campaign?.id,
          adItemId: router?.query?.adItemId,
          step: 0,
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
          campaignId: campaign?.id,
          adItemId: adItem?.id,
          step: 1,
        },
      });
    }
  };

  return (
    <CreativeFormProvider onSubmit={handleFormSubmit}>
      {({ isValid, dirty }) => {
        return (
          <OffsiteFormLayout
            pageTitle={campaign?.name ?? ''}
            backTitle="Visit Ad Item"
            onBackClick={() => router.back()}
            offsiteStepsConfig={OffsiteStepsConfigInitialValue(router.pathname, {
              campaignId: campaign?.id,
              adItemId: adItem?.id,
            })}
            handleSubStepClick={handleSubStepClick}
            ActionComponent={() => (
              <>
                <Button
                  size="small"
                  variant="text-only"
                  label="Discard"
                  onClick={() => {
                    router.push({
                      pathname: `${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${adItem?.id}`,
                    });
                  }}
                />
                <Button size="small" label="Submit Changes" disabled={!isValid || !dirty} type="submit" />
              </>
            )}
          >
            <UnifiedCreativeForm />
            {/* <SocialCreativeForm /> */}
          </OffsiteFormLayout>
        );
      }}
    </CreativeFormProvider>
  );
};

AddSocialCreativeContainer.getLayout = page => (
  <DataLayout title="Add Creative">
    <SocialCampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </SocialCampaignDetailsProvider>
  </DataLayout>
);

export default AddSocialCreativeContainer;
