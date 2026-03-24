import React from 'react';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import PlacementForm from '../components/placement-form.component';

const PlacementFormContainer: NextPageWithLayout = () => {
  return <PlacementForm />;
};

PlacementFormContainer.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default PlacementFormContainer;
