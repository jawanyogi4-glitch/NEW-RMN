import React from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import Head from 'next/head';
import GearsAnimation from '@/assets/animation/gears.gif';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from './maintenance-page.module.scss';

const MaintenancePage: React.FC = () => {
  const router = useRouter();
  const { maintenance } = useConfigs();

  const handleRefresh = () => {
    router.reload();
  };

  return (
    <div className={styles.container}>
      <Head>
        <title>Under Maintenance</title>
      </Head>
      <div className={styles.card}>
        <div className={styles.illustration}>
          <img src={GearsAnimation.src} alt="Maintenance Gears" />
        </div>
        <Typography variant="h1-semibold" textAlign="center" color={carterColors['brand-700']}>
          {maintenance?.title}
        </Typography>
        <Typography variant="body-large-regular" textAlign="center" lineHeight="1.8" verticalPadding="24px">
          {maintenance?.description}
        </Typography>
        <Typography variant="body-large-regular">Thank you for your patience!</Typography>
        <Button
          variant="text-only"
          label="Refresh Page"
          size="small"
          className={styles.cta_button}
          onClick={handleRefresh}
        />
      </div>
    </div>
  );
};

export default MaintenancePage;
