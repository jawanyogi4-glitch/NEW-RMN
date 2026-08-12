import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { PageHeader, Button, defineTabs, Tabs } from 'carter-dsl';
import { PlusIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import ROUTES from '@/common/routes';
import { NextPageWithLayout } from '@/types/common';
import AdUnitList from './tabs/ad-unit-list/ad-unit-list.component';
import PlacementList from './tabs/placement-list/placement-list.component';
import styles from './inventory.module.scss';

const AD_UNITS_TAB = 'ad-units';
const PLACEMENTS_TAB = 'placements';

const Inventory: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { currentTab, handleTabChange } = useTabChangeHelper({
    defaultTab: AD_UNITS_TAB,
  });
  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;
  const isPlacementTab = currentTab === PLACEMENTS_TAB;

  const inventoryTabs = useMemo(
    () =>
      defineTabs([
        {
          label: 'Ad Units',
          value: AD_UNITS_TAB,
          content: AdUnitList,
        },
        {
          label: 'Placements',
          value: PLACEMENTS_TAB,
          content: PlacementList,
        },
      ]),
    [],
  );

  return (
    <div className={`${styles.container} ${isPlacementTab ? styles.placements_mode : ''}`}>
      <PageHeader
        title="Inventory"
        sticky
        description="Manage your ad units and placements across all platforms."
        actions={
          hasInventoryEditAccess ? (
            <Button
              variant="primary"
              size="small"
              data-testid={
                isPlacementTab ? 'inventory-new-placement-button' : 'inventory-new-adunit-button'
              }
              startIcon={<PlusIcon />}
              onClick={() =>
                router.push(isPlacementTab ? ROUTES.INVENTORY.ADD_PLACEMENT : ROUTES.INVENTORY.ADD_AD_UNIT)
              }
            >
              {isPlacementTab ? 'New Placement' : 'New Ad Unit'}
            </Button>
          ) : null
        }
      />

      <Tabs
        tabs={inventoryTabs}
        defaultTab={AD_UNITS_TAB}
        activeTab={currentTab}
        onTabChange={handleTabChange}
        className={styles.tabs}
        contentClassName={styles.tabs_content}
      />
    </div>
  );
};

Inventory.getLayout = page => {
  return <InternalLayout head={{ title: 'Inventory' }}>{page}</InternalLayout>;
};

export default Inventory;
