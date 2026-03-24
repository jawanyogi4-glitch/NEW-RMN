import { UnifiedAdItem } from 'types';

export const getInventoryDetailsForUnifiedAdItem = (adItem: UnifiedAdItem) => {
  const list: Array<{
    label: string;
    value: Array<string>;
  }> = [];

  if (adItem?.inventory?.sellerTypes?.length) {
    list.push({
      label: 'Inventory Type',
      value: adItem.inventory?.sellerTypes ?? [],
    });
  }

  if (adItem?.inventory?.placements?.length) {
    list.push({
      label: 'Placements',
      value: adItem?.inventory?.placements?.map(item => item.name as string) ?? [],
    });
  }

  if (adItem?.inventory?.sourceDomains?.length) {
    list.push({
      label: 'Source Domains',
      value: adItem?.inventory?.sourceDomains ?? [],
    });
  }

  if (adItem?.inventory?.sourceApps?.length) {
    list.push({
      label: 'Source Apps',
      value: adItem?.inventory?.sourceApps ?? [],
    });
  }

  if (adItem?.interests?.length) {
    list.push({
      label: 'Interests',
      value: adItem?.interests ?? [],
    });
  }

  if (adItem?.blockedApps?.length) {
    list.push({
      label: 'Blocked Apps',
      value: adItem?.blockedApps ?? [],
    });
  }

  if (adItem?.blockedCategories?.length) {
    list.push({
      label: 'Blocked Categories',
      value: adItem?.blockedCategories ?? [],
    });
  }

  if (adItem?.blockedDomains?.length) {
    list.push({
      label: 'Blocked Publishers',
      value: adItem?.blockedDomains ?? [],
    });
  }

  return list;
};
