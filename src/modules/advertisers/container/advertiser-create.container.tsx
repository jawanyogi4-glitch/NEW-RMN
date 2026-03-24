import InternalLayout from '@/layouts/internal-layout/internal-layout';
import AdvertiserForm from '../components/advertiser-form.component';

const AdvertiserCreateContainer = () => <AdvertiserForm />;

AdvertiserCreateContainer.getLayout = (
  page: boolean | React.ReactPortal | null | undefined,
) => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default AdvertiserCreateContainer;
