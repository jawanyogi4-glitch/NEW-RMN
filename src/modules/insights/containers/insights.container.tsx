import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import LookerInsightService from '@/services/looker-insights/looker-insights.service';
import DataLoader from '@/components/data-loader/data-loader.component';
import PageHeader from '@/components/page-header/page-header.component';
import useUser from '@/contexts/user-data/user-data.hook';
import LookerEmbed from '../components/looker-embed/looker-embed.component';
import styles from '../styles/insights.module.scss';

const COOKIELESS_ENABLED = process.env.NEXT_PUBLIC_INSIGHT_COOKIELESS_ENABLED === 'true';

const SignedUrlInsights: React.FC<{ insightId: string | string[] | undefined }> = ({
  insightId,
}) => {
  const insightService = useMemo(() => new LookerInsightService(), []);

  const { data: signedUrlData, isLoading: urlLoading } = useSWR(
    insightId ? { key: 'getSignedUrl', id: insightId } : null,
    payload =>
      payload?.id ? insightService.getInsightDashboardSignedUrl({ id: Number(payload.id) }) : undefined,
    { revalidateOnFocus: false, revalidateOnReconnect: false },
  );

  const dashboardUrl = signedUrlData?.data?.getInsightDashboardSignedUrl?.url;

  if (urlLoading) return <DataLoader />;
  return <iframe title="looker-insights" className={styles.content} src={dashboardUrl || ''} />;
};

const CookielessInsights: React.FC<{ insightId: string | string[] | undefined }> = ({
  insightId,
}) => {
  const { user, isLoading } = useUser();

  if (isLoading || !user || !insightId) return <DataLoader />;
  return (
    <LookerEmbed
      dashboardId={String(insightId)}
      userId={String(user.id)}
      accountId={String(user.accountId)}
    />
  );
};

const Insights: NextPageWithLayout = () => {
  const {
    query: { id: insightId },
    isReady,
  } = useRouter();

  return (
    <div className={styles.container}>
      <PageHeader title="Insights" />
      {!isReady ? (
        <DataLoader />
      ) : COOKIELESS_ENABLED ? (
        <CookielessInsights insightId={insightId} />
      ) : (
        <SignedUrlInsights insightId={insightId} />
      )}
    </div>
  );
};

Insights.getLayout = page => {
  return <InternalLayout head={{ title: 'Insights' }}>{page}</InternalLayout>;
};

export default Insights;
