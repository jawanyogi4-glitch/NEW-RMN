import useUser from '../user-data/user-data.hook';

const useSocialCampaignPermission = () => {
  const { permission } = useUser();

  const hasFullAccess = permission?.OFFSITE_CAMPAIGNS.fullAccess;
  const hasNoAccess = permission?.OFFSITE_CAMPAIGNS.noAccess;

  return {
    hasFullAccess,
    hasNoAccess,
  };
};

export default useSocialCampaignPermission;
