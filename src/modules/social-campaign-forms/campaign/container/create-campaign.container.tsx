import React, { useMemo, useRef } from 'react';
import { Button } from 'carter-dsl';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { getCampaignJourneyLabels } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { showAlert } from '@/redux/actions';
import useAccount from '@/contexts/account/account-data.hook';
import CampaignDetailsProvider from '../../contexts/campaign-details.provider';
import AdItemDetailsProvider from '../../contexts/ad-item-details.provider';
import { useCampaignFormQueryHelper } from '../helper/campaign-progress.helper';
import { UnifiedCampaignFormProvider } from '../context/campaign-form.provider';
import { UnifiedCampaignFormInput } from '../helper/campaign-form.type';
import { buildUnifiedCampaignInputFromForm } from '../helper/campaign-form.helper';
import UnifiedCampaignForm from '../components/unified-campaign-form/unified-campaign-form.component';

const CreateSocialCampaign: NextPageWithLayout = () => {
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { campaignId, activeStep, handleCampaignRoute } = useCampaignFormQueryHelper();
  const isSaveAndExit = useRef<boolean>();
  const { timeZone } = useAccount();

  const handleCampaignSubmit = async (socialCampaign: UnifiedCampaignFormInput) => {
    const shouldExit = isSaveAndExit.current;

    const campaignPayload = buildUnifiedCampaignInputFromForm(socialCampaign, timeZone);

    let nextCampaignId;
    if (campaignId) {
      const response = await campaignService.updateUnifiedCampaign({
        id: campaignId,
        campaign: campaignPayload,
      });
      nextCampaignId = response?.data?.updateUnifiedCampaign?.id as string;
    } else {
      const response = await campaignService.createUnifiedCampaign({
        campaign: campaignPayload,
      });
      nextCampaignId = response?.data?.createUnifiedCampaign?.id as string;
      if (nextCampaignId) {
      }
    }

    if (nextCampaignId) {
      showAlert({
        title: `Campaign ${campaignId ? 'Updated' : 'Created'} Successfully !`,
        variant: 'success',
      });
      if (shouldExit) {
        handleCampaignRoute({ mode: 'save-exit', nextId: nextCampaignId });
      } else {
        handleCampaignRoute({ mode: 'save', nextId: nextCampaignId });
      }
    }
  };

  const handleCampaignReset = () => {
    handleCampaignRoute({ mode: 'exit' });
  };

  const campaignBtnLabels = getCampaignJourneyLabels(activeStep, 'campaign');

  return (
    <UnifiedCampaignFormProvider onSubmit={handleCampaignSubmit}>
      {({ values, errors, dirty }) => (
        <OffsiteFormLayout
          pageTitle={values.name || ''}
          backTitle="View Campaigns"
          onBackClick={() => handleCampaignRoute({ mode: 'back' })}
          offsiteStepsConfig={OffsiteStepsConfigInitialValue()}
          ActionComponent={() => (
            <>
              <Button size="small" variant="tertiary" onClick={handleCampaignReset}>
                Discard
              </Button>
              <Button
                size="small"
                variant="tertiary"
                disabled={Object.keys(errors).length > 0 || !dirty}
                type="submit"
                onClick={() => {
                  isSaveAndExit.current = true;
                }}
              >
                {campaignBtnLabels.saveButton}
              </Button>
              <Button
                size="small"
                disabled={Object.keys(errors).length > 0 || !dirty}
                type="submit"
                onClick={() => {
                  isSaveAndExit.current = false;
                }}
              >
                {campaignBtnLabels.nextButton}
              </Button>
            </>
          )}
        >
          <UnifiedCampaignForm />
        </OffsiteFormLayout>
      )}
    </UnifiedCampaignFormProvider>
  );
};

CreateSocialCampaign.getLayout = page => (
  <DataLayout title="Create Unified Campaign">
    <CampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </CampaignDetailsProvider>
  </DataLayout>
);

export default CreateSocialCampaign;
