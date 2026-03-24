import React from 'react';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import AdUnitForm from '../components/ad-unit-form.component';

const AdUnitFormContainer: NextPageWithLayout = () => {
  return <AdUnitForm />;
};

AdUnitFormContainer.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default AdUnitFormContainer;
