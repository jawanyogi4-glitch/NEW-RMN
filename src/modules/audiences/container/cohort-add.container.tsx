import React from 'react';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import CohortForm from '../components/cohort/cohort-form/cohort-form.component';

const CohortAddContainer: NextPageWithLayout = () => <CohortForm />;

CohortAddContainer.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default CohortAddContainer;
