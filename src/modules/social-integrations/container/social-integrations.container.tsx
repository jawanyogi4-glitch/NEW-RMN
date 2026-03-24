import React from 'react';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import IntegratedChannels from '../components/integration-channels.component';
import styles from '../styles/social-integrations.module.scss';

const SocialIntegrations: NextPageWithLayout = () => {
  return (
    <>
      <PageHeader title="Integrations" />
      <div className={styles.container}>
        <IntegratedChannels />
      </div>
    </>
  );
};

SocialIntegrations.getLayout = page => {
  return <InternalLayout head={{ title: 'Social Integrations' }}>{page}</InternalLayout>;
};

export default SocialIntegrations;
