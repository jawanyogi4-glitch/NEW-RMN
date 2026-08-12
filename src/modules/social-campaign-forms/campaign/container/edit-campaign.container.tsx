import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button } from 'carter-dsl';
import { UnifiedCampaignInput } from 'types';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import ROUTES from '@/common/routes';
import useAccount from '@/contexts/account/account-data.hook';
import {
  CampaignDateUpdateModal,
  ConfirmBudgetUpdateModal,
  isCampaignEditConfirmEnabled,
  useCampaignEditConfirm,
} from '@/modules/social-campaign-forms/common/unified-edit-confirm';
import { useCampaignFormQueryHelper } from '../helper/campaign-progress.helper';
import { UnifiedCampaignFormInput } from '../helper/campaign-form.type';
import { UnifiedCampaignFormProvider } from '../context/campaign-form.provider';
import SocialCampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import UnifiedCampaignForm from '../components/unified-campaign-form/unified-campaign-form.component';

const EditCampaignContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const campaignId = query.campaignId as string;
  const adItemId = query.adItemId as string;
  const creativeId = query.creativeId as string;
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const mediaPlanService = useMemo(() => new UnifiedMediaPlanService(), []);
  const { handleCampaignRoute } = useCampaignFormQueryHelper();
  const { timeZone } = useAccount();
  const { campaign } = useCampaignDetails();

  const internalMediaPlanId = campaign?.internalMediaPlanId;
  const { data: mediaPlanData } = useSWR(
    internalMediaPlanId
      ? { key: 'media-plan-status-for-campaign-edit-confirm', mediaPlanId: internalMediaPlanId }
      : null,
    () => mediaPlanService.getMediaPlanById({ mediaPlanId: internalMediaPlanId as string }, { silent: true }),
  );

  const editConfirmEnabled = useMemo(
    () => isCampaignEditConfirmEnabled(campaign, mediaPlanData?.mediaPlan?.status),
    [campaign, mediaPlanData?.mediaPlan?.status],
  );

  const persistCampaign = useCallback(
    async (campaignPayload: UnifiedCampaignInput) => {
      try {
        const editedCampaignResponse = await campaignService.updateUnifiedCampaign({
          id: campaignId,
          campaign: campaignPayload,
        });
        return Boolean(editedCampaignResponse?.data?.updateUnifiedCampaign?.id);
      } catch (error) {
        logger.error(error);
        return false;
      }
    },
    [campaignId, campaignService],
  );

  const {
    adItems,
    isConfirming,
    showDateModal,
    showBudgetModal,
    pending,
    beginSubmit,
    handleDateConfirm,
    handleBudgetConfirm,
    handleCancel,
  } = useCampaignEditConfirm({
    campaign,
    campaignId,
    timeZone,
    persistCampaign,
    editConfirmEnabled,
  });

  const completeCampaignSave = (ok: boolean) => {
    if (!ok) return;
    showAlert({ title: 'Campaign Updated Successfully !', variant: 'success' });
    handleCampaignRoute({ mode: 'save-exit', nextId: campaignId });
  };

  const handleFormSubmit = async (formValues: UnifiedCampaignFormInput) => {
    // Block accidental form submit while confirm modals are open (e.g. date picker OK click-through).
    if (showDateModal || showBudgetModal) {
      return;
    }
    completeCampaignSave(await beginSubmit(formValues));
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
                variant="tertiary"
                onClick={() => {
                  router.push({
                    pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`,
                  });
                }}
              >
                Discard
              </Button>
              <Button size="small" disabled={!dirty || !isValid || isConfirming} type="submit">
                Submit Changes
              </Button>
            </>
          )}
        >
          <UnifiedCampaignForm />
          <CampaignDateUpdateModal
            open={showDateModal}
            adItems={adItems}
            previousStartDate={campaign?.startDate}
            previousEndDate={campaign?.endDate}
            initialStartDate={pending?.formValues.startDate ?? values.startDate}
            initialEndDate={pending?.formValues.endDate ?? values.endDate}
            campaignStatus={campaign?.status}
            onCancel={handleCancel}
            onConfirm={async payload => completeCampaignSave(await handleDateConfirm(payload))}
            isConfirming={isConfirming}
          />
          <ConfirmBudgetUpdateModal
            open={showBudgetModal}
            adItems={adItems}
            previousBudgetCents={Number(campaign?.totalBudget ?? 0)}
            nextBudgetDisplay={Number(pending?.formValues.totalBudget ?? values.totalBudget ?? 0)}
            currency={values.currency || 'USD'}
            onCancel={handleCancel}
            onConfirm={async payload => completeCampaignSave(await handleBudgetConfirm(payload))}
            isConfirming={isConfirming}
          />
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
