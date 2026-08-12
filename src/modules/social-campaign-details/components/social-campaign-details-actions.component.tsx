import { Button, MoreMenu, carterColors } from 'carter-dsl';
import { Maybe, UnifiedCampaign, StatusType } from 'types';
import { ChevronDown, FileIcon, FileTextIcon } from 'lucide-react';
import { useRouter } from 'next/router';
import { PencilIcon, PlusIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import { isOffsiteCampaignActionAllowed } from '@/common/helpers';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import ROUTES from '@/common/routes';
import styles from '../styles/social-campaign-details-actions.module.scss';

interface ISocialCampaignDetailsActions {
  campaign?: Maybe<UnifiedCampaign>;
  handleEdit: () => void;
  handleAddNewAdItem: () => void;
  handleSubmitForMediaPlan: () => void;
  onRePublishMediaPlan: () => void;
}

const SocialCampaignDetailsActions: React.FC<ISocialCampaignDetailsActions> = props => {
  const { campaign, handleEdit, handleAddNewAdItem, handleSubmitForMediaPlan, onRePublishMediaPlan } = props;
  const { hasFullAccess } = useSocialCampaignPermission();
  const { isAdvertiser } = useUser();
  const router = useRouter();

  const isModificationAllowed = isOffsiteCampaignActionAllowed(campaign ?? ({} as UnifiedCampaign), isAdvertiser);
  const canModifyCampaign =
    hasFullAccess &&
    ![StatusType.Inactive, StatusType.Completed].includes((campaign as UnifiedCampaign)?.status as StatusType);

  const handleViewMediaPlan = () => {
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.PUBLISH_CAMPAIGN,
      query: { id: campaign?.internalMediaPlanId, unifiedCampaignId: campaign?.id },
    });
  };

  const hasExistingMediaPlan = !!campaign?.internalMediaPlanId;
  const canCreateMediaPlan = !!campaign?.canCreateMediaPlan;
  const hasUnifiedChanges = !!campaign?.hasUnifiedChanges;
  const showDropdown = hasExistingMediaPlan && (hasUnifiedChanges || canCreateMediaPlan);
  const isMediaPlanVisible = canCreateMediaPlan || hasExistingMediaPlan;

  return (
    <div className={styles.container}>
      {canModifyCampaign && isModificationAllowed && (
        <Button
          variant="secondary"
          size="small"
          className={styles.edit_campaign_button}
          hideShadow
          disabled={campaign?.status === StatusType.Pending}
          aria-label="Edit Campaign"
          onClick={handleEdit}
        >
          <PencilIcon size={16} color={carterColors['brand-600']} />
        </Button>
      )}

      {isMediaPlanVisible &&
        (showDropdown ? (
          <MoreMenu
            triggerAriaLabel="Media plan actions"
            trigger={
              <Button
                size="small"
                variant="tertiary"
                startIcon={<FileTextIcon size={16} color={carterColors['brand-700']} />}
                endIcon={<ChevronDown size={16} color={carterColors['brand-700']} />}
                data-testid="media-plan-dropdown-trigger"
              >
                Media Plan
              </Button>
            }
            items={[
              {
                id: 'view-media-plan',
                label: 'View Media Plan',
                onClick: handleViewMediaPlan,
              },
              ...(hasUnifiedChanges || canCreateMediaPlan
                ? [
                    {
                      id: 'republish-media-plan',
                      label: 'Re-Publish Plan',
                      onClick: onRePublishMediaPlan,
                    },
                  ]
                : []),
            ]}
          />
        ) : (
          <Button
            startIcon={<FileIcon />}
            size="small"
            variant="tertiary"
            onClick={() => {
              if (canCreateMediaPlan) {
                handleSubmitForMediaPlan();
                return;
              }
              if (hasExistingMediaPlan) {
                handleViewMediaPlan();
              }
            }}
          >
            Media Plan
          </Button>
        ))}

      {canModifyCampaign && isModificationAllowed && (
        <Button startIcon={<PlusIcon />} size="small" onClick={handleAddNewAdItem}>
          New Ad Item
        </Button>
      )}
    </div>
  );
};

export default SocialCampaignDetailsActions;
