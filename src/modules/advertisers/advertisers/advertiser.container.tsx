import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { PageHeader, Button, defineTabs, Tabs } from 'carter-dsl';
import { PlusIcon } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useUser from '@/contexts/user-data/user-data.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { AdvertiserTabTitle, AdvertiserTabs } from '../common/advertiser.common';
import AdvertiserList from './tabs/advertiser-list/advertiser-list.component';
import ParentCompanyList from './tabs/parent-company-list/parent-company-list.component';
import styles from './advertiser.module.scss';

const Advertiser: NextPageWithLayout = () => {
  const router = useRouter();
  const { currentTab, handleTabChange } = useTabChangeHelper({
    defaultTab: AdvertiserTabs.ADVERTISER,
  });
  const { permission } = useUser();

  const advertiserTabs = useMemo(
    () =>
      defineTabs([
        {
          label: AdvertiserTabs.ADVERTISER,
          value: AdvertiserTabs.ADVERTISER,
          content: AdvertiserList,
        },
        {
          label: AdvertiserTabs.PARENT,
          value: AdvertiserTabs.PARENT,
          content: ParentCompanyList,
        },
      ]),
    [],
  );

  const pageInfo = AdvertiserTabTitle(currentTab);
  const showAction = permission?.ADVERTISER_MANAGEMENT.fullAccess;

  return (
    <div className={styles.container}>
      <PageHeader
        title={pageInfo.title}
        sticky
        description={pageInfo.description}
        actions={
          showAction ? (
            <Button
              variant="primary"
              size="small"
              data-testid={
                pageInfo.buttonLabel === 'New Advertiser' ? 'advertiser-create-button' : `${pageInfo.route}-button`
              }
              startIcon={<PlusIcon />}
              onClick={() => router.push(pageInfo.route)}
            >
              {pageInfo.buttonLabel}
            </Button>
          ) : null
        }
      />

      <Tabs
        tabs={advertiserTabs}
        defaultTab={AdvertiserTabs.ADVERTISER}
        activeTab={currentTab}
        onTabChange={handleTabChange}
      />
    </div>
  );
};

Advertiser.getLayout = page => {
  return <InternalLayout head={{ title: 'Advertiser' }}>{page}</InternalLayout>;
};

export default Advertiser;
