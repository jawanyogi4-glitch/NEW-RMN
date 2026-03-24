import ROUTES from '@/common/routes';

export const AdvertiserTabs = {
  ADVERTISER: 'Advertiser',
  PARENT: 'Parent Company',
};

export const AdvertiserTabTitle = (tab: string) => {
  switch (tab) {
    case 'parent company':
      return {
        title: 'Parent Company',
        buttonLabel: 'New Parent Company',
        route: ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER,
      };
      break;
    default:
      return {
        title: 'Advertiser',
        buttonLabel: 'New Advertiser',
        route: ROUTES.ADVERTISERS.ADD_ADVERTISER,
      };
  }
};
