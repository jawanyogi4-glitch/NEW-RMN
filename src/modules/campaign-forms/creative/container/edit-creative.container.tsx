import { Button } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { mutate } from 'swr';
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

const EditCreativeContainer: NextPageWithLayout = () => {
  const router = useRouter();
  const { user } = useUser();
  const creativeService = useMemo(() => new CreativeService(), []);
  const creativeId = router.query.creativeId as string;
  const { campaign } = useCampaignDetails();
  const { adItem } = useAdItemDetails();
  const handleFormSubmit = async (creativeInput: CreativeInput) => {
    try {
      if (creativeInput.adSize === 'VIDEO') {
        const { isValid } = await validateVideoInput(creativeInput);

        if (!isValid) return;
      }

      const creativeResponse = await creativeService.updateCreative({
        id: creativeId,
        creativeInput,
      });
      CarterAnalyticsHelper.createUpdateCreativeEvent(creativeResponse.data?.updateCreative as Creative, {
        user_id: user?.email,
        status: 'created',
      });

      await mutate({ key: 'creative-details-for-preview-drawer', creativeId }, undefined, { revalidate: true });

      showAlert({ title: 'Creative Successfully Updated!', variant: 'success' });
      router.back();
    } catch (error) {
      logger.error(error);
    }
  };

  return (
    <CreativeFormProvider onSubmit={handleFormSubmit}>
      {({ values, dirty }) => (
        <FormLayout
          backTitle="Edit Creative"
          layoutRef={useCreativeFormContext().layoutRef}
          progressConfigs={getCreativeProgressArray({ campaign, adItem, creative: values })}
          pageTitle={adItem?.campaignName ?? ''}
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

EditCreativeContainer.getLayout = page => (
  <DataLayout title="Edit Creative">
    <CampaignDetailsProvider>
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </CampaignDetailsProvider>
  </DataLayout>
);

export default EditCreativeContainer;
