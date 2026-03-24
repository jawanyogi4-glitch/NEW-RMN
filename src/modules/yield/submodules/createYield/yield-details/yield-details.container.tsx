import { useRouter } from 'next/router';
import useSWR from 'swr';
import { useMemo } from 'react';
import { YieldGroupByIdQuery } from 'types';
import { Button } from 'shyftlabs-dsl';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import YieldDetailOverview from '@/modules/yield/components/yield-overview/yield-overview.component';
import { LabelToolTip } from '@/components/tooltip';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import YieldService from '@/services/yield/yield.service';
import DashboardProvider from '@/modules/dashboard/context/dashboard.provider';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from './yield-details.module.scss';
import YieldDetailsTab from './yield-details-tab/yield-details-tab.component';

const YieldDetailsContainer = () => {
  const { query, push } = useRouter();
  const { permission } = useUser();
  const yieldId = query.id as string;
  const yieldService = useMemo(() => new YieldService(), []);
  const { data, isLoading } = useSWR({ key: 'yield-details-by-id', yieldId }, payload =>
    payload.yieldId ? yieldService.getYieldGroupById({ id: payload.yieldId }) : undefined,
  );
  const yieldGroup = data?.yieldGroupById;

  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoading}
        title={<LabelToolTip label={yieldGroup?.name as string} />}
        breadcrumbs={[{ label: 'Yield Groups', url: ROUTES.YIELD.GROUP }, { label: yieldId ?? '' }]}
        ActionComponent={() =>
          permission?.YIELD.fullAccess ? (
            <Button
              label="Edit Yield"
              variant="text-only"
              size="small"
              onClick={() => {
                push(`${ROUTES.YIELD.EDIT}/${yieldId}`);
              }}
            />
          ) : null
        }
      />
      {!isLoading && yieldGroup?.id && (
        <div className={styles.yield_details_container}>
          <YieldDetailOverview yieldGroup={yieldGroup as YieldGroupByIdQuery['yieldGroupById']} />
          <YieldDetailsTab id={yieldId as string} />
        </div>
      )}
    </div>
  );
};

YieldDetailsContainer.getLayout = (page: React.ReactNode) => {
  return (
    <InternalLayout head={{ title: 'Yield Details' }}>
      <DashboardProvider>{page}</DashboardProvider>
    </InternalLayout>
  );
};

export default YieldDetailsContainer;
