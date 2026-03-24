import ROUTES from '@/common/routes';

export const InventoryTabs = {
  ADUNIT: 'Ad Units',
  PLACEMENT: 'Placements',
};

export const InventoryActions = (tab: string) => {
  if (tab === 'placements') {
    return {
      title: 'Placements',
      buttonLabel: 'New Placement',
      route: ROUTES.INVENTORY.ADD_PLACEMENT,
    };
  } else {
    return {
      title: 'Ad Units',
      buttonLabel: 'New Ad Unit',
      route: ROUTES.INVENTORY.ADD_AD_UNIT,
      testId:'inventory-new-adunit-button'
    };
  }
};
