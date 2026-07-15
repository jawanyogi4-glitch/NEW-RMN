import AudiexContainer from '@/modules/audiex/container/audiex.container';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';

const AudiexPage: NextPageWithLayout = () => {
  return <AudiexContainer />;
};

AudiexPage.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default AudiexPage;
