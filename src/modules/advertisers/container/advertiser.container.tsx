import React from 'react';
import { useRouter } from 'next/router';
import { Button as CarterButton, CarterTabType, CarterTabs } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import { PlusIcon } from '@/lib/icons';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useUser from '@/contexts/user-data/user-data.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import styles from '../styles/advertisers.module.scss';
import AdvertiserComponent from '../components/advertiser.component';
import ParentCompanyComponent from '../components/parent-company.component';
import { AdvertiserTabTitle, AdvertiserTabs } from '../common/advertiser.common';

const tabs: CarterTabType[] = [
  {
    title: AdvertiserTabs.ADVERTISER,
    component: AdvertiserComponent,
  },
  {
    title: AdvertiserTabs.PARENT,
    component: ParentCompanyComponent,
  },
];
const Advertiser = () => {
  const router = useRouter();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const { permission } = useUser();
  const getCurrentTab = () => {
    if (!currentTab) return AdvertiserTabs.ADVERTISER.toLowerCase();
    return currentTab.toString();
  };
  const pageInfo = AdvertiserTabTitle(getCurrentTab());
  return (
    <div>
      <PageHeader
        title={pageInfo.title}
        ActionComponent={() => {
          if (permission?.ADVERTISER_MANAGEMENT.fullAccess) {
            const { buttonLabel, route } = pageInfo;
            return (
              <CarterButton
                variant="primary"
                label={buttonLabel}
                data-testid={buttonLabel == 'New Advertiser' ? 'advertiser-create-button' : `${route}-button`}
                icon={<PlusIcon />}
                iconPosition="left"
                onClick={() => router.push(route)}
                size="small"
              />
            );
          }
          return null;
        }}
      />

      <div className={styles.container}>
        <CarterTabs variant="pill" tabs={tabs} activeTab={currentTab} onChange={handleTabChange} noPadding />
      </div>
    </div>
  );
};

Advertiser.getLayout = (page: boolean | React.ReactPortal | null | undefined) => {
  return <InternalLayout head={{ title: 'Advertiser' }}>{page}</InternalLayout>;
};

export default Advertiser;
