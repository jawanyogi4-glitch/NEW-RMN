import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import BulkRequestDetails from '../component/bulk-request-details.component';

const BulkRequestDetailsContainer: NextPageWithLayout = () => {
  return <BulkRequestDetails />;
};

BulkRequestDetailsContainer.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default BulkRequestDetailsContainer;
