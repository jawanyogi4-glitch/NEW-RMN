import React from 'react';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import styles from '../styles/social-integrations.module.scss';
import SocialIntegrationsComponent from '../components/social-integrations.component';

const SocialIntegrations: NextPageWithLayout = () => {
  return (
    <div className={styles.container}>
      <SocialIntegrationsComponent />
    </div>
  );
};

SocialIntegrations.getLayout = page => {
  return <InternalLayout head={{ title: 'Unified Integrations' }}>{page}</InternalLayout>;
};

export default SocialIntegrations;
