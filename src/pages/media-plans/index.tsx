import MediaPlansContainer from '@/modules/media-plans/container/media-plans.container';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';

const MediaPlansPage: NextPageWithLayout = () => {
  return <MediaPlansContainer />;
};

MediaPlansPage.getLayout = page => {
  return <InternalLayout head={{ title: 'Media Plans' }}>{page}</InternalLayout>;
};

export default MediaPlansPage;
