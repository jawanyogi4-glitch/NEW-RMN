import ROUTES from '@/common/routes';

export const AdvertiserTabs = {
  ADVERTISER: 'Advertiser',
  PARENT: 'Parent Company',
} as const;

export const AdvertiserTabTitle = (tab?: string) => {
  const normalized = (tab ?? '').toLowerCase();
  if (normalized === AdvertiserTabs.PARENT.toLowerCase()) {
    return {
      title: AdvertiserTabs.PARENT,
      buttonLabel: 'New Parent Company',
      route: ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER,
      description: 'Manage parent companies and their linked advertisers.',
    };
  }
  return {
    title: AdvertiserTabs.ADVERTISER,
    buttonLabel: 'New Advertiser',
    route: ROUTES.ADVERTISERS.ADD_ADVERTISER,
    description: 'Create and manage advertisers, categories, and revenue sharing.',
  };
};
