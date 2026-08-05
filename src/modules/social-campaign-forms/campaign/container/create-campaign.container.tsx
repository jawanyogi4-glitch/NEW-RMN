import React, { useMemo, useRef } from 'react';
import { Button } from 'shyftlabs-dsl';
import { UnifiedCampaignInput } from 'types';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { getCampaignJourneyLabels } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { OffsiteStepsConfigInitialValue } from '@/layouts/offsite-form-layout/helpers/offsite-steps-config';
import { OffsiteFormLayout } from '@/layouts/offsite-form-layout/offsite-form-layout.component';
import { showAlert } from '@/redux/actions';
import { budgetMultiplyByHundred } from '@/common/social.helper';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import useAccount from '@/contexts/account/account-data.hook';
import CampaignDetailsProvider from '../../contexts/campaign-details.provider';
import AdItemDetailsProvider from '../../contexts/ad-item-details.provider';
import { useCampaignFormQueryHelper } from '../helper/campaign-progress.helper';
import { UnifiedCampaignFormProvider } from '../context/campaign-form.provider';
import { UnifiedCampaignFormInput } from '../helper/campaign-form.type';
import UnifiedCampaignForm from '../components/unified-campaign-form/unified-campaign-form.component';

const CreateSocialCampaign: NextPageWithLayout = () => {
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { campaignId, activeStep, handleCampaignRoute } = useCampaignFormQueryHelper();
  const isSaveAndExit = useRef<boolean>();
  const { timeZone } = useAccount();

  const handleCampaignSubmit = async (socialCampaign: UnifiedCampaignFormInput) => {
    const shouldExit = isSaveAndExit.current;
    delete socialCampaign.ownerName;
    delete socialCampaign.userType;
    if (!socialCampaign.mediaPlanId) {
      delete socialCampaign.mediaPlanId;
    }

    const campaignPayload: UnifiedCampaignInput = {
      ...socialCampaign,
      totalBudget: budgetMultiplyByHundred(socialCampaign.totalBudget),
      startDate: DateUtils.getStartDateInUTC(socialCampaign.startDate, timeZone),
      endDate: DateTimeParser.utc(socialCampaign.endDate).format(`${DATE_FORMAT.DEFAULT}.SSS[Z]`),
    };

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
              <Button size="small" variant="text-only" label="Discard" onClick={handleCampaignReset} />
              <Button
                size="small"
                variant="tertiary"
                label={campaignBtnLabels.saveButton}
                disabled={Object.keys(errors).length > 0 || !dirty}
                type="submit"
                onClick={() => {
                  isSaveAndExit.current = true;
                }}
              />
              <Button
                size="small"
                label={campaignBtnLabels.nextButton}
                disabled={Object.keys(errors).length > 0 || !dirty}
                type="submit"
                onClick={() => {
                  isSaveAndExit.current = false;
                }}
              />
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
