import { PlusIcon } from 'lucide-react';
import { useRouter } from 'next/router';
import { Button, CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import ROUTES from '@/common/routes';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import useUser from '@/contexts/user-data/user-data.hook';
import { NextPageWithLayout } from '@/types/common';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import styles from './yield-listing.module.scss';
import YieldGroupsList from './tabs/yield-groups-list/yield-groups-list.component';
import SSPList from './tabs/ssp-list/ssp-list.component';

const YieldListingComponent: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { currentTab, handleTabChange } = useTabChangeHelper();

  const tabs: Array<CarterTabType> = [
    {
      title: 'Yield Groups',
      component: YieldGroupsList,
    },
    {
      title: 'SSP',
      component: SSPList,
    },
  ];

  return (
    <div className={styles.container}>
      <PageHeader
        title="Yield Groups & SSP"
        ActionComponent={() =>
          permission?.YIELD?.fullAccess ? (
            <div className={styles.header_container}>
              <Button
                label="Create Yield Group"
                icon={<PlusIcon />}
                iconPosition="left"
                size="small"
                variant="primary"
                onClick={() => router.push(ROUTES.YIELD.CREATE)}
              />
            </div>
          ) : null
        }
      />

      <div className={styles.body_container}>
        <CarterTabs activeTab={currentTab} onChange={handleTabChange} tabs={tabs} variant="pill" noPadding />
      </div>
    </div>
  );
};

YieldListingComponent.getLayout = page => <InternalLayout head={{ title: 'Yield Listing' }}>{page}</InternalLayout>;
export default YieldListingComponent;
