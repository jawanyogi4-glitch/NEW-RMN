import { Creative, Maybe, StatusType } from 'types';
import { isCampaignActionAllowed } from '@/common/helpers';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';

export const useCreativeActionsHelper = (creative?: Maybe<Creative>) => {
  const { isAdvertiser } = useUser();
  const { hasFullAccess } = useCampaignPermission();

  const isNotActionable =
    [StatusType.Inactive, StatusType.Completed, StatusType.Pending].includes(creative?.status as StatusType) ||
    creative?.underReview;
  const isActionAllowed = isCampaignActionAllowed(creative ?? {}, isAdvertiser);

  const isViewable = [StatusType.Inactive, StatusType.Completed].includes(creative?.status as StatusType);

  return {
    canEditCreative: !isNotActionable && hasFullAccess && isActionAllowed,
    canViewCreative: isViewable,
  };
};
