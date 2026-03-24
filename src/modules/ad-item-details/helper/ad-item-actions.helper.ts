import { AdItem, Maybe, StatusType } from 'types';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { isCampaignActionAllowed } from '@/common/helpers';

export const useAdItemActionsHelper = (adItem?: Maybe<AdItem>) => {
  const { isAdvertiser } = useUser();
  const { hasFullAccess } = useCampaignPermission();

  const isNotActionable =
    [StatusType.Inactive, StatusType.Completed].includes(adItem?.status as StatusType) || adItem?.underReview;
  const isActionAllowed = isCampaignActionAllowed(adItem ?? {}, isAdvertiser);

  return {
    canEditAdItem: !isNotActionable && hasFullAccess && isActionAllowed,
    canAddCreative: ![StatusType.Inactive, StatusType.Completed].includes(adItem?.status as StatusType),
  };
};
