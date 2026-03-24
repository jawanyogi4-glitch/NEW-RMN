import { Button } from 'shyftlabs-dsl';
import { Campaign, Maybe, StatusType } from 'types';
import { PlusIcon } from '@/lib/icons';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { isCampaignActionAllowed } from '@/common/helpers';
import styles from '../styles/components/campaign-details-actions.module.scss';

interface ICampaignDetailsActions {
  campaign?: Maybe<Campaign>;
  handleEdit: () => void;
  handleSubmitForApproval: () => void;
  handleAddNewAdItem: () => void;
}

const CampaignDetailsActions: React.FC<ICampaignDetailsActions> = props => {
  const { campaign, handleEdit, handleAddNewAdItem, handleSubmitForApproval } = props;
  const { hasFullAccess } = useCampaignPermission();
  const { isAdvertiser } = useUser();

  const isModificationAllowed = isCampaignActionAllowed(campaign ?? {}, isAdvertiser);
  const canModifyCampaign =
    hasFullAccess && ![StatusType.Inactive, StatusType.Completed].includes(campaign?.status as StatusType);
  const canSubmitCampaign = campaign?.allowSubmitForApproval;
  return (
    <div className={styles.container}>
      {canModifyCampaign && isModificationAllowed && (
        <Button
          label="Edit Campaign Name"
          disabled={campaign?.status === StatusType.Pending}
          variant="text-only"
          size="small"
          onClick={handleEdit}
        />
      )}
      {canSubmitCampaign && isModificationAllowed && (
        <Button
          label="Submit for Approval"
          variant="tertiary"
          size="small"
          onClick={handleSubmitForApproval}
          data-testid="campaign-submit-approval-button"
        />
      )}
      {canModifyCampaign && isModificationAllowed && (
        <Button label="New Ad Item" icon={<PlusIcon />} size="small" iconPosition="left" onClick={handleAddNewAdItem} />
      )}
    </div>
  );
};

export default CampaignDetailsActions;
