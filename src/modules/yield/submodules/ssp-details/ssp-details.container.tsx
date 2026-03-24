import { Button, CarterTabs, Chip, StatusChip, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { ActivityType } from 'types';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import YieldService from '@/services/yield/yield.service';
import ROUTES from '@/common/routes';
import FieldItem from '@/components/field-item/field-item.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { toTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import YieldSSPActivityLog from '../yield-ssp-activity-logs/yield-ssp-activity-logs.component';
import styles from './ssp-details.module.scss';
import SSPPerformance from './ssp-performance/ssp-performance.component';
import YieldGroupsForSSP from './yield-groups-for-ssp/yield-groups-for-ssp.component';

const SSPDetails: NextPageWithLayout = () => {
  const yieldService = useMemo(() => new YieldService(), []);
  const { permission } = useUser();
  const { query, push } = useRouter();

  const { data, isLoading } = useSWR(query.id ? { key: 'ssp-details-by-id', id: query.id } : null, payload =>
    yieldService.getSSPGroupById({ id: payload.id }),
  );

  const sspDetails = data?.supplySidePlatformById;

  const overviewList = useMemo(() => {
    const list: Array<{ label: string; value: React.ReactNode }> = [];
    list.push(
      {
        label: 'Status',
        value: <StatusChip label={sspDetails?.status ?? ''} />,
      },
      {
        label: 'Ad Type',
        value: <TableMoreItem options={(sspDetails?.adTypes ?? []).map(item => ({ label: toTitleCase(item) }))} />,
      },
      {
        label: 'Deal Type',
        value: sspDetails?.dealType ? toTitleCase(sspDetails?.dealType) : '--',
      },
      {
        label: 'Created On',
        value: <DateTime date={sspDetails?.createdAt} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      },
      {
        label: 'SSP APIs',
        value: <TableMoreItem options={(sspDetails?.sspApi ?? []).map(item => ({ label: item }))} />,
      },
    );
    return list;
  }, [sspDetails]);

  const tabs = useMemo(
    () => [
      {
        title: 'Performance',
        component: SSPPerformance,
      },
      {
        title: 'Yield Groups',
        component: YieldGroupsForSSP,
      },
      {
        title: 'Activity Logs',
        component: YieldSSPActivityLog,
        additionalData: {
          id: sspDetails?.id,
          idKey: 'sspIds',
          filterOptions: [ActivityType.AddSupplySidePlatform, ActivityType.EditSupplySidePlatform].map(item => ({
            label: toTitleCase(item),
            value: item,
          })),
        },
      },
    ],
    [sspDetails],
  );

  const handleEditSSPClick = () => {
    push(`${ROUTES.YIELD.SSP_CONFIGURE}/${query.id}`);
  };

  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoading}
        title={
          <div className={styles.page_title}>
            <Chip disabled label={sspDetails?.id} />
            <Typography variant="body-large-semibold" trimLength={30}>
              {sspDetails?.sspName}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'SSP', url: ROUTES.YIELD.SSP_TAB },
          {
            label: sspDetails?.sspName ?? '',
          },
        ]}
        ActionComponent={() =>
          permission?.YIELD.fullAccess ? (
            <Button onClick={handleEditSSPClick} variant="text-only" size="small" label="Edit SSP" />
          ) : null
        }
      />
      <div className={styles.body_container}>
        <div className={styles.overview}>
          {overviewList.map(item => (
            <FieldItem key={item.label} {...item} />
          ))}
        </div>
        <CarterTabs tabs={tabs} variant="pill" noPadding />
      </div>
    </div>
  );
};

SSPDetails.getLayout = page => <InternalLayout head={{ title: 'SSP Details' }}>{page}</InternalLayout>;

export default SSPDetails;
