import React from 'react';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import CohortForm from '../components/cohort/cohort-form/cohort-form.component';

const CohortEditContainer: NextPageWithLayout = () => <CohortForm />;

CohortEditContainer.getLayout = (
  page: boolean | React.ReactChild | React.ReactFragment | React.ReactPortal | null | undefined,
) => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default CohortEditContainer;
