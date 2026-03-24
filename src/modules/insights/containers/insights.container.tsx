import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import LookerInsightService from '@/services/looker-insights/looker-insights.service';
import DataLoader from '@/components/data-loader/data-loader.component';
import PageHeader from '@/components/page-header/page-header.component';
import styles from '../styles/insights.module.scss';

const Insights: NextPageWithLayout = () => {
  const {
    query: { id: insightId },
    isReady,
  } = useRouter();
  const insightService = useMemo(() => new LookerInsightService(), []);

  const { data: signedUrlData, isLoading: urlLoading } = useSWR(
    isReady && insightId
      ? {
          key: 'getSignedUrl',
          id: insightId,
        }
      : null,

    payload => (payload?.id ? insightService.getInsightDashboardSignedUrl({ id: Number(payload.id) }) : undefined),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  const dashboardUrl = signedUrlData?.data?.getInsightDashboardSignedUrl?.url;

  return (
    <div className={styles.container}>
      <PageHeader title="Insights" />
      {!isReady || urlLoading ? (
        <DataLoader />
      ) : (
        <iframe title="looker-insights" className={styles.content} src={dashboardUrl || ''} />
      )}
    </div>
  );
};

Insights.getLayout = page => {
  return <InternalLayout head={{ title: 'Insights' }}>{page}</InternalLayout>;
};

export default Insights;
