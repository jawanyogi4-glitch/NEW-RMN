import { Button } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import { NextPageWithLayout } from '@/types/common';
import AdItemFormProvider from '../context/ad-item-form.provider';
import AdItemForm from '../component/ad-item-form.component';
import { getAdItemProgressArray } from '../../helpers/campaign-progress.helper';
import CampaignDetailsProvider, { useCampaignDetails } from '../../contexts/campaign-details.provider';

const ViewAdItem: NextPageWithLayout = () => {
  const router = useRouter();
  const { campaign } = useCampaignDetails();

  return (
    <AdItemFormProvider>
      {({ values }) => (
        <FormLayout
          pageTitle={values?.campaignName}
          backTitle="Ad Item Details"
          progressConfigs={getAdItemProgressArray({ campaign, adItem: values })}
          ActionComponent={() => (
            <Button size="small" variant="text-only" label="Close" onClick={() => router.back()} />
          )}
        >
          <AdItemForm />
        </FormLayout>
      )}
    </AdItemFormProvider>
  );
};

ViewAdItem.getLayout = page => (
  <DataLayout title="View Ad Item">
    <CampaignDetailsProvider>{page}</CampaignDetailsProvider>
  </DataLayout>
);

export default ViewAdItem;
