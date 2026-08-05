import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Button } from 'shyftlabs-dsl';
import { UnifiedCampaignInput } from 'types';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import { budgetMultiplyByHundred } from '@/common/social.helper';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import ROUTES from '@/common/routes';
import useAccount from '@/contexts/account/account-data.hook';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import { useCampaignFormQueryHelper } from '../helper/campaign-progress.helper';
import { UnifiedCampaignFormInput } from '../helper/campaign-form.type';
import { UnifiedCampaignFormProvider } from '../context/campaign-form.provider';
import SocialCampaignDetailsProvider from '../../contexts/campaign-details.provider';
import UnifiedCampaignForm from '../components/unified-campaign-form/unified-campaign-form.component';

const EditCampaignContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const campaignId = query.campaignId as string;
  const adItemId = query.adItemId as string;
  const creativeId = query.creativeId as string;
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { handleCampaignRoute } = useCampaignFormQueryHelper();
  const { timeZone } = useAccount();

  const handleFormSubmit = async (campaign: UnifiedCampaignFormInput) => {
    delete campaign.ownerName;
    delete campaign.userType;
    delete campaign.campaignAllottedBudget;
    delete campaign.id;
    try {
      const editedCampaignResponse = await campaignService.updateUnifiedCampaign({
        id: campaignId,
        campaign: {
          ...campaign,
          totalBudget: budgetMultiplyByHundred(campaign.totalBudget),
          startDate: DateUtils.getStartDateInUTC(campaign.startDate, timeZone),
          endDate: DateTimeParser.utc(campaign.endDate).format(`${DATE_FORMAT.DEFAULT}.SSS[Z]`),
        } as UnifiedCampaignInput,
      });

      const hasSuccessfulEdit = editedCampaignResponse?.data?.updateUnifiedCampaign?.id;

      if (hasSuccessfulEdit) {
        showAlert({ title: 'Campaign Updated Successfully !', variant: 'success' });
        handleCampaignRoute({ mode: 'save-exit', nextId: campaignId });
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const handleSubStepClick = (subStepId: string) => {
    const currentConfig = OffsiteStepsConfigInitialValue(router.pathname, {
      campaignId: campaignId || '',
      adItemId: adItemId || '',
      creativeId: creativeId || '',
      step: router.query.step as string,
    });

    const isSubStepDisabled = currentConfig.steps
      .flatMap(step => step.subSteps || [])
      .find(subStep => subStep.key === subStepId)?.disabled;

    if (isSubStepDisabled) {
      return;
    }

    const routeConfig = {
      'creative-details': {
        pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE,
        query: { campaignId, adItemId, step: 2 },
      },
      details: {
        pathname: adItemId ? ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT : ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
        query: { campaignId, step: 1, ...(adItemId && { adItemId }) },
      },
      placement: {
        pathname: adItemId ? ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT : ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
        query: { campaignId, step: 1, ...(adItemId && { adItemId }) },
      },
      budget: {
        pathname: adItemId ? ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT : ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
        query: { campaignId, step: 1, ...(adItemId && { adItemId }) },
      },
      targeting: {
        pathname: adItemId ? ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT : ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
        query: { campaignId, step: 1, ...(adItemId && { adItemId }) },
      },
    } as const;

    const config = routeConfig[subStepId as keyof typeof routeConfig];
    if (config) {
      router.push(config);
    }
  };

  return (
    <UnifiedCampaignFormProvider onSubmit={handleFormSubmit}>
      {({ values, dirty, isValid }) => (
        <OffsiteFormLayout
          pageTitle={values?.name || ''}
          backTitle="View Campaigns"
          offsiteStepsConfig={OffsiteStepsConfigInitialValue(router.pathname, {
            campaignId: campaignId || '',
            adItemId: adItemId || '',
            creativeId: creativeId || '',
            step: router.query.step as string,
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
                    pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`,
                  });
                }}
              />
              <Button size="small" label="Submit Changes" disabled={!dirty || !isValid} type="submit" />
            </>
          )}
        >
          <UnifiedCampaignForm />
        </OffsiteFormLayout>
      )}
    </UnifiedCampaignFormProvider>
  );
};

EditCampaignContent.getLayout = page => (
  <DataLayout title="Edit Unified Campaign">
    <SocialCampaignDetailsProvider>{page}</SocialCampaignDetailsProvider>
  </DataLayout>
);

export default EditCampaignContent;
