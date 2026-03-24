import { useRouter } from 'next/router';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
import AdItemDetailsViewProvider from '../context/ad-item-details-view.provider';
import AdItemDetails from '../component/ad-item-details.component';

const AdItemDetailsContainer: NextPageWithLayout = () => {
  const router = useRouter();
  const adItemId = router.query?.id as string;
  return (
    <CampaignWarningProvider>
      <AdItemDetailsViewProvider id={adItemId}>
        <AdItemDetails />
      </AdItemDetailsViewProvider>
    </CampaignWarningProvider>
  );
};

AdItemDetailsContainer.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default AdItemDetailsContainer;
