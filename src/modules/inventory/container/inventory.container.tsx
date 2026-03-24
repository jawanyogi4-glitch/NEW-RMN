import React from 'react';
import { useRouter } from 'next/router';
import { CarterTabs as Tabs, CarterTabType, Button as CarterButton } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import useUser from '@/contexts/user-data/user-data.hook';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { NextPageWithLayout } from '@/types/common';
import styles from '../styles/inventory.module.scss';
import AdUnitTable from '../components/ad-units.component';
import PlacementTable from '../components/placement.component';
import { InventoryActions, InventoryTabs } from '../common/inventory.common';

const tabs: CarterTabType[] = [
  {
    title: InventoryTabs.ADUNIT,
    component: AdUnitTable,
    additionalData: {
      testId: 'adUnit-tab',
    },
  },
  {
    title: InventoryTabs.PLACEMENT,
    component: PlacementTable,
    additionalData: {
      test: 'placement-tab',
    },
  },
];

const Inventory: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;

  const pageInfo = InventoryActions(currentTab);

  return (
    <>
      <PageHeader
        title="Inventory"
        ActionComponent={() => {
          if (hasInventoryEditAccess) {
            const { buttonLabel, route, testId } = pageInfo;
            return (
              <CarterButton
                variant="primary"
                label={buttonLabel}
                onClick={() => router.push(route)}
                size="small"
                data-testid={testId}
              />
            );
          }
          return null;
        }}
      />
      <div className={styles.container}>
        <Tabs noPadding tabs={tabs} variant="pill" activeTab={currentTab} onChange={handleTabChange} />
      </div>
    </>
  );
};

Inventory.getLayout = page => {
  return <InternalLayout head={{ title: 'Inventory' }}>{page}</InternalLayout>;
};

export default Inventory;
