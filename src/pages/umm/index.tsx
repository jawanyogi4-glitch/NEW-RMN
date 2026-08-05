import React from 'react';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import UMMContainer from '@/modules/umm/container/umm.container';

const UMMPage: NextPageWithLayout = () => {
  return <UMMContainer />;
};

UMMPage.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default UMMPage;
