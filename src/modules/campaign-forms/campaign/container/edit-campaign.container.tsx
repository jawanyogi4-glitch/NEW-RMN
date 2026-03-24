import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Button } from 'shyftlabs-dsl';
import { Campaign, CampaignInput } from 'types';
import CampaignService from '@/services/campaign/campaign.service';
import { NextPageWithLayout } from '@/types/common';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import { CampaignFormProvider } from '@/modules/campaign-forms/campaign/context/campaign-form.provider';
import { getCampaignProgressArray } from '@/modules/campaign-forms/helpers/campaign-progress.helper';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import { CarterAnalyticsHelper } from '@/common/carter-analytics.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import CampaignForm from '../components/campaign-form.component';

const EditCampaign: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const { user } = useUser();
  const campaignId = query.campaignId as string;
  const campaignService = useMemo(() => new CampaignService(), []);

  const handleFormSubmit = async (campaign: CampaignInput) => {
    try {
      const response = await campaignService.updateCampaign({
        id: campaignId,
        campaign,
      });
      showAlert({ title: 'Campaign Updated Successfully !', variant: 'success' });
      CarterAnalyticsHelper.createUpdateCampaignEvent(response.data?.updateCampaign as Campaign, { user_id: user?.email,  status: 'updated' });
      router.back();
    } catch (error) {
      logger.error(error);
    }
  };

  return (
    <CampaignFormProvider onSubmit={handleFormSubmit}>
      {({ values, dirty }) => (
        <FormLayout
          pageTitle={values.name}
          backTitle="View Campaigns"
          progressConfigs={getCampaignProgressArray({ campaign: values })}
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
              <Button size="small" label="Submit Changes" disabled={!dirty} type="submit" data-testid="campaign-submit-changes-button" />
            </>
          )}
        >
          <CampaignForm />
        </FormLayout>
      )}
    </CampaignFormProvider>
  );
};

EditCampaign.getLayout = page => <DataLayout title="Edit Campaign">{page}</DataLayout>;

export default EditCampaign;
