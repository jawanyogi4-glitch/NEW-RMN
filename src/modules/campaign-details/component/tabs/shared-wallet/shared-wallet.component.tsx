import { useRouter } from 'next/router';
import { Campaign, EligibleSharedWalletMapping, SectionType } from 'types';
import SharedWalletTable from '@/components/shared-wallet-table/shared-wallet-table.component';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import styles from '../../../styles/components/tabs/shared-wallet.module.scss';

interface ISharedWalletProps {
  campaign?: Campaign;
  refetchCampaignDetails: () => void;
}

const SharedWallet: React.FC<ISharedWalletProps> = props => {
  const { campaign, refetchCampaignDetails } = props;
  const router = useRouter();
  const { hasFullAccess } = useCampaignPermission();
  const { enableSharedWalletAtCampaignLevel } = useFeatureFlag();
  const campaignId = router?.query?.id as string;
  const eligibleWallets = (campaign?.eligibleSharedWalletCandidates ?? []) as Array<EligibleSharedWalletMapping>;

  return (
    <SharedWalletTable
      ids={{
        campaignId,
      }}
      className={styles.container}
      isCreateNewButtonVisible={
        enableSharedWalletAtCampaignLevel &&
        hasFullAccess &&
        Number(campaign?.eligibleSharedWalletCandidates?.length) > 0
      }
      eligibleWallets={eligibleWallets}
      isEditAllowed={hasFullAccess}
      listFilters={{
        campaignId,
        section: SectionType.Campaign,
      }}
      onActionComplete={() => {
        refetchCampaignDetails();
      }}
    />
  );
};

export default SharedWallet;
