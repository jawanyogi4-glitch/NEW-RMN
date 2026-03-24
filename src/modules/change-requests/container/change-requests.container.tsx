import React from 'react';
import { CarterTabType, CarterTabs } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import ActiveReqListing from '../components/active-requests/active-req-listing.component';
import ArchiveListing from '../components/archived/archive-listing.component';
import styles from '../styles/change-requests.module.scss';

const ChangeRequests = () => {
  const tabs: CarterTabType[] = [
    {
      title: 'Active Requests',
      component: ActiveReqListing,
    },
    {
      title: 'Archived',
      component: ArchiveListing,
    },
  ];

  const { currentTab, handleTabChange } = useTabChangeHelper();

  return (
    <>
      <PageHeader title="Approval Requests" />
      <div className={styles.tabs_container}>
        <CarterTabs variant="pill" tabs={tabs} activeTab={currentTab} onChange={handleTabChange} noPadding />
      </div>
    </>
  );
};

ChangeRequests.getLayout = (page: boolean | React.ReactPortal | null | undefined) => {
  return <InternalLayout head={{ title: 'Campaign Request' }}>{page}</InternalLayout>;
};

export default ChangeRequests;
