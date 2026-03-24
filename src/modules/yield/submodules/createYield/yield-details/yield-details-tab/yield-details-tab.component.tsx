import React, { useMemo } from 'react';
import { CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { ActivityType } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { toTitleCase } from '@/common/helpers';
import YieldSSPActivityLog from '../../../yield-ssp-activity-logs/yield-ssp-activity-logs.component';
import styles from './yield-details-tab.module.scss';
import YieldIdPerformance from './yield-id-performance/yield-id-performance.component';
import YieldIdAdTags from './yield-id-ad-tags/yield-id-ad-tags.component';
import YieldIdTargeting from './yield-id-targeting/yield-id-targeting.component';

const YieldDetailsTab: NextPageWithLayout<{ id: string }> = ({ id }) => {
  const { currentTab, handleTabChange } = useTabChangeHelper();

  const tabs: CarterTabType[] = useMemo(() => {
    const tabList: CarterTabType[] = [
      {
        title: 'Performance',
        component: YieldIdPerformance,
        additionalData: {
          id,
        },
      },
      {
        title: 'Ad Tags',
        component: YieldIdAdTags,
        additionalData: {
          id,
        },
      },
      {
        title: 'Targeting Configuration',
        component: YieldIdTargeting,
        additionalData: {
          id,
        },
      },
      {
        title: 'Activity Logs',
        component: YieldSSPActivityLog,
        additionalData: {
          id,
          idKey: 'yieldGroupIds',
          filterOptions: [ActivityType.AddYieldGroup, ActivityType.EditYieldGroup].map(item => ({
            label: toTitleCase(item),
            value: item,
          })),
        },
      },
    ];
    return tabList;
  }, [id]);

  return (
    <div className={styles.container}>
      <CarterTabs tabs={tabs} noPadding variant="pill" onChange={handleTabChange} activeTab={currentTab} />
    </div>
  );
};

YieldDetailsTab.getLayout = page => {
  return <InternalLayout head={{ title: 'Campaign' }}>{page}</InternalLayout>;
};

export default YieldDetailsTab;
