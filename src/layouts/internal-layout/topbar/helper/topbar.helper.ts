import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { useMediaQuery } from '@/lib/material-ui';

const MOBILE_VIEW_MEDIA_QUERY = '(min-width: 320px) and (max-width: 767px)';

const useTopbarHelper = () => {
  const { isPublisher, isAdvertiser, permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableReleaseNotes, enableChatAgent } = useFeatureFlag();
  const hasApprovalRequestAccess = permission?.APPROVAL_REQUESTS.fullAccess || permission?.APPROVAL_REQUESTS.viewAccess;
  const hasSearchPermission =
    !permission?.AD_INVENTORY_PLACEMENTS.noAccess ||
    (isPublisher && !permission?.ALL_PUBLISHER_CAMPAIGNS.noAccess) ||
    (isAdvertiser && !permission?.ALL_ADVERTISER_CAMPAIGNS.noAccess);

  const enableApprovalRequest = platformScope.onsite && isPublisher && hasApprovalRequestAccess;
  const enableNotification = platformScope.onsite;
  const isMobile = useMediaQuery(MOBILE_VIEW_MEDIA_QUERY);

  return {
    enableReleaseNotes,
    enableChatAgent,
    enableNotification,
    enableApprovalRequest,
    hasSearchPermission,
    isMobile,
  };
};

export default useTopbarHelper;
