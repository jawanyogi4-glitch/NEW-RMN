import { UserType } from 'types';
import useUser from '../user-data/user-data.hook';

const useCampaignPermission = () => {
  const { user, permission } = useUser();
  const isPublisher = user?.userType === UserType.Publisher;

  const hasFullAccess = isPublisher
    ? permission?.ALL_PUBLISHER_CAMPAIGNS.fullAccess || permission?.ALL_ADVERTISER_CAMPAIGNS.fullAccess
    : permission?.ALL_ADVERTISER_CAMPAIGNS.fullAccess;
  const hasViewAccess = isPublisher
    ? permission?.ALL_PUBLISHER_CAMPAIGNS.viewAccess || permission?.ALL_ADVERTISER_CAMPAIGNS.viewAccess
    : permission?.ALL_ADVERTISER_CAMPAIGNS.viewAccess;
  const hasNoAccess = isPublisher
    ? permission?.ALL_PUBLISHER_CAMPAIGNS.noAccess && permission?.ALL_ADVERTISER_CAMPAIGNS.noAccess
    : permission?.ALL_ADVERTISER_CAMPAIGNS.noAccess;

  return {
    hasFullAccess,
    hasViewAccess,
    hasNoAccess,
  };
};

export default useCampaignPermission;
