import { useRouter } from 'next/router';
import { Button } from 'shyftlabs-dsl';
import { NextPageWithLayout } from '@/types/common';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import AdItemDetailsProvider, { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { CreativeFormProvider, useCreativeFormContext } from '../context/creative-form.provider';
import { getCreativeProgressArray } from '../../helpers/campaign-progress.helper';
import CreativeForm from '../components/creative-form.component';

const ViewCreative: NextPageWithLayout = () => {
  const router = useRouter();
  const { adItem } = useAdItemDetails();

  return (
    <CreativeFormProvider>
      {({ values }) => (
        <FormLayout
          backTitle="Creative"
          layoutRef={useCreativeFormContext().layoutRef}
          progressConfigs={getCreativeProgressArray({ creative: values })}
          pageTitle={adItem?.campaignName ?? ''}
          ActionComponent={() => (
            <>
              <Button
                size="small"
                variant="text-only"
                label="Close"
                onClick={() => {
                  router.back();
                }}
              />
            </>
          )}
        >
          <CreativeForm />
        </FormLayout>
      )}
    </CreativeFormProvider>
  );
};

ViewCreative.getLayout = page => {
  return (
    <DataLayout title="View Creative">
      <AdItemDetailsProvider>{page}</AdItemDetailsProvider>
    </DataLayout>
  );
};

export default ViewCreative;
