import { Button } from 'shyftlabs-dsl';
import { Maybe, UnifiedCampaign, StatusType } from 'types';
import { BookCheck } from 'lucide-react';
import { useRouter } from 'next/router';
import { PlusIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import { isOffsiteCampaignActionAllowed } from '@/common/helpers';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import ROUTES from '@/common/routes';
import { closeDialog, showDialog } from '@/redux/actions';
import styles from '../styles/social-campaign-details-actions.module.scss';

interface ISocialCampaignDetailsActions {
  campaign?: Maybe<UnifiedCampaign>;
  handleEdit: () => void;
  handleAddNewAdItem: () => void;
  handleSubmitForMediaPlan: () => void;
}

const SocialCampaignDetailsActions: React.FC<ISocialCampaignDetailsActions> = props => {
  const { campaign, handleEdit, handleAddNewAdItem, handleSubmitForMediaPlan } = props;
  const { hasFullAccess } = useSocialCampaignPermission();
  const { isAdvertiser } = useUser();
  const router = useRouter();

  const isModificationAllowed = isOffsiteCampaignActionAllowed(campaign ?? ({} as UnifiedCampaign), isAdvertiser);
  const canModifyCampaign =
    hasFullAccess &&
    ![StatusType.Inactive, StatusType.Completed].includes((campaign as UnifiedCampaign)?.status as StatusType);

  const showMediaPlanCreationDialog = () => handleSubmitForMediaPlan();

  const handleEditExistingMediaPlan = () => {
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.PUBLISH_CAMPAIGN,
      query: { id: campaign?.internalMediaPlanId, unifiedCampaignId: campaign?.id },
    });
  };

  const handleMediaPlanClick = () => {
    if (campaign?.canCreateMediaPlan && !!campaign?.internalMediaPlanId) {
      showDialog({
        title: 'Choose Media Plan Action',
        description: 'You have an existing media plan. Would you like to create a new one or edit the current plan?',
        variant: 'info',
        onClose: closeDialog,
        confirmButtonProps: {
          label: 'Create New Plan',
          onClick: showMediaPlanCreationDialog,
        },
        rejectButtonProps: {
          label: 'Edit Current Plan',
          onClick: handleEditExistingMediaPlan,
        },
      });
      return;
    }

    if (campaign?.canCreateMediaPlan) {
      showMediaPlanCreationDialog();
      return;
    }

    if (campaign?.internalMediaPlanId) {
      handleEditExistingMediaPlan();
    }
  };

  const isMediaPlanVisible = campaign?.canCreateMediaPlan || !!campaign?.internalMediaPlanId;

  return (
    <div className={styles.container}>
      {canModifyCampaign && isModificationAllowed && (
        <Button
          label="Edit Offsite Campaign"
          disabled={campaign?.status === StatusType.Pending}
          variant="text-only"
          size="small"
          onClick={handleEdit}
        />
      )}

      {isMediaPlanVisible && (
        <Button
          label="Media Plan"
          icon={<BookCheck />}
          size="small"
          variant="tertiary"
          iconPosition="left"
          onClick={handleMediaPlanClick}
        />
      )}

      {canModifyCampaign && isModificationAllowed && (
        <Button label="New Ad Item" icon={<PlusIcon />} size="small" iconPosition="left" onClick={handleAddNewAdItem} />
      )}
    </div>
  );
};

export default SocialCampaignDetailsActions;
