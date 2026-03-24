import { useRouter } from 'next/router';
import { Maybe, SectionType, StatusType, Wallet } from 'types';
import SharedWalletTable from '@/components/shared-wallet-table/shared-wallet-table.component';
import styles from './wallet-tabs.module.scss';

interface ISharedWalletTab {
  walletInfo: Maybe<Wallet>;
}

const SharedWalletTab = ({ walletInfo }: ISharedWalletTab) => {
  const router = useRouter();
  const walletId = router?.query?.id as string;

  return (
    <SharedWalletTable
      ids={{
        walletId,
      }}
      isWalletSection
      isCreateNewButtonVisible={!!walletInfo?.isEditAllowed && walletInfo?.status !== StatusType.Inactive}
      isEditAllowed={!!walletInfo?.isEditAllowed && walletInfo?.status !== StatusType.Inactive}
      className={styles.container}
      listFilters={{
        walletId,
        section: SectionType.Wallet,
      }}
    />
  );
};

export default SharedWalletTab;
