import { Button } from 'shyftlabs-dsl';
import { AdItemInput } from 'types';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import { NextPageWithLayout } from '@/types/common';
import AdItemService from '@/services/ad-item/ad-item.service';
import CreativeService from '@/services/creative/creative.service';
import ROUTES from '@/common/routes';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import { CarterAnalyticsHelper } from '@/common/carter-analytics.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import AdItemFormProvider from '../context/ad-item-form.provider';
import AdItemForm from '../component/ad-item-form.component';
import { getAdItemProgressArray } from '../../helpers/campaign-progress.helper';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { useAdItemFormStatus } from '../context/ad-item-status.provider';
import { useAutoFillTargeting } from '../context/autofill-targeting.provider';
import { createBulkCreativeAutofillController } from '../helper/bulk-creative-autofill.helper';

const EditAdItem: NextPageWithLayout = () => {
  const router = useRouter();
  const { user } = useUser();
  const { campaign } = useCampaignDetails();
  const adItemService = useMemo(() => new AdItemService(), []);
  const creativeService = useMemo(() => new CreativeService(), []);
  const adItemId = router.query.adItemId;
  const bulkCreativeAutofill = useMemo(() => createBulkCreativeAutofillController(), []);

  const handleOnSubmit = async (adItemInput: AdItemInput, helper: any) => {
    try {
      if (!helper.isEqualValues) {
        const response= await adItemService.updateAdItem({ id: adItemId as string, adItemInput });
        if (response?.data?.updateAdItem) {
          CarterAnalyticsHelper.createUpdateAdItemEvent(response?.data?.updateAdItem, { user_id: user?.email,  status: 'updated' });
        }
      }
      const bulkCreativeInput = bulkCreativeAutofill.getCreateBulkCreativePayload(adItemInput);
      if (bulkCreativeInput?.length) {
        creativeService.createBulkCreative({
          adItemId: adItemId as string,
          productCreativeInput: bulkCreativeInput,
        });
        showAlert({ title: 'Ad Item With Creatives Updated Successfully !', variant: 'success' });
      } else {
        showAlert({ title: 'Ad Item Updated Successfully !', variant: 'success' });
      }
      router.push(`${ROUTES.AD_ITEM.BASE}/${adItemId}`);
    } catch (error) {
      logger.error(error);
    }
  };

  const isSubmitButtonForCreativeEnabled = ({
    dirty,
    hasCreativeTargeting,
    isValid,
  }: Record<'dirty' | 'hasCreativeTargeting' | 'isValid', boolean>) => {
    if (hasCreativeTargeting) {
      return isValid;
    }
    return dirty;
  };

  return (
    <AdItemFormProvider onSubmit={handleOnSubmit}>
      {({ values, isValid, dirty }) => (
        <FormLayout
          pageTitle={values?.campaignName}
          backTitle="Edit Ad Item Details"
          layoutRef={useAdItemFormStatus().layoutRef}
          progressConfigs={getAdItemProgressArray({ campaign, adItem: values })}
          ActionComponent={() => {
            const { targetingState } = useAutoFillTargeting();
            const { autoGenerateCreative, targetingScope } = targetingState;
            return (
              <>
                <Button size="small" variant="text-only" label="Discard" onClick={() => router.back()} />
                {autoGenerateCreative && (
                  <Button
                    label="Submit Changes and Generate Creatives"
                    variant="tertiary"
                    size="small"
                    type="submit"
                    disabled={
                      !isSubmitButtonForCreativeEnabled({
                        dirty,
                        isValid,
                        hasCreativeTargeting: targetingScope === 'creative',
                      })
                    }
                    onClick={() => {
                      bulkCreativeAutofill.captureFromTargetingState(targetingState);
                    }}
                  />
                )}
                {!autoGenerateCreative && (
                  <Button
                    size="small"
                    label="Submit Changes"
                    disabled={!dirty}
                    type="submit"
                    data-testid="aditem-submit-button"
                    onClick={() => {
                      bulkCreativeAutofill.reset();
                    }}
                  />
                )}
              </>
            );
          }}
        >
          <AdItemForm />
        </FormLayout>
      )}
    </AdItemFormProvider>
  );
};

EditAdItem.getLayout = page => (
  <DataLayout title="Edit Ad Item">
    <CampaignDetailsProvider>{page}</CampaignDetailsProvider>
  </DataLayout>
);

export default EditAdItem;
