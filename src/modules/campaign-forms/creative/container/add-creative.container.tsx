import { Button } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Creative, CreativeInput } from 'types';
import logger from '@/common/logger';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import CreativeService from '@/services/creative/creative.service';
import { showAlert } from '@/redux/actions';
import { CarterAnalyticsHelper } from '@/common/carter-analytics.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { CreativeFormProvider, useCreativeFormContext } from '../context/creative-form.provider';
import CreativeForm from '../components/creative-form.component';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { getCreativeProgressArray } from '../../helpers/campaign-progress.helper';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { validateVideoInput } from '../../ad-item/helper/ad-item-form.helper';

const AddCreativeContainer: NextPageWithLayout = () => {
  const router = useRouter();
  const creativeService = useMemo(() => new CreativeService(), []);
  const { campaign } = useCampaignDetails();
  const { adItem } = useAdItemDetails();
  const { user } = useUser();

  const handleFormSubmit = async (creativeInput: CreativeInput) => {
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
        showAlert({ title: 'Creative Successfully Created !', variant: 'success', testId: 'creative-success-message' });
        router.back();
      }
    } catch (error) {
      logger.error(error);
    }
  };

  return (
    <CreativeFormProvider onSubmit={handleFormSubmit}>
      {({ values, dirty }) => (
        <FormLayout
          backTitle="Add Creative"
          progressConfigs={getCreativeProgressArray({ campaign, adItem, creative: values })}
          layoutRef={useCreativeFormContext().layoutRef}
          pageTitle={adItem?.campaignName ?? ''}
          backButtonTestId="creative-back-button"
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
              <Button size="small" label="Submit Changes" disabled={!dirty} type="submit" />
            </>
          )}
        >
          <CreativeForm />
        </FormLayout>
      )}
    </CreativeFormProvider>
  );
};

AddCreativeContainer.getLayout = page => (
  <DataLayout title="Add Creative">
    <CampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </CampaignDetailsProvider>
  </DataLayout>
);

export default AddCreativeContainer;
