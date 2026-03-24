import InternalLayout from '@/layouts/internal-layout/internal-layout';
import AdvertiserForm from '../components/advertiser-form.component';

const AdvertiserEditContainer = () => <AdvertiserForm />;

AdvertiserEditContainer.getLayout = (
  page: boolean | React.ReactPortal | null | undefined,
) => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default AdvertiserEditContainer;
