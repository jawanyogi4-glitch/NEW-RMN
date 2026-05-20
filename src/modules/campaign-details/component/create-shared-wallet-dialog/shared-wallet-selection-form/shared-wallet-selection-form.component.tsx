import { useEffect, useState } from 'react';
import { useFormikContext } from 'formik';
import { AdItemMappingForSharedWallet, EligibleSharedWalletMapping } from 'types';
import { Button } from 'shyftlabs-dsl';
import {
  getSelectedAdItemsMap,
  SharedWalletDialogFormValues,
  updateAdItemSelection,
} from '../shared-wallet-form.utils';
import AdItemPreviewCardForSharedWallet from './common/ad-item-preview-card-for-shared-wallet/ad-item-preview-card-for-shared-wallet.component';
import styles from './shared-wallet-selection-form.module.scss';
import EligibleSharedWalletGroup from './common/eligible-shared-wallet-group/eligible-shared-wallet-group.component';

interface SharedWalletSelectionFormProps {
  eligibleWallets: EligibleSharedWalletMapping[];
  onCancel: () => void;
  onContinue: () => void;
  continueDisabled?: boolean;
}

const getInitialExpandedWalletIds = (wallets: EligibleSharedWalletMapping[]) =>
  Object.fromEntries(wallets.filter(wallet => wallet.walletId).map(wallet => [wallet.walletId as string, true]));

const SharedWalletSelectionForm: React.FC<SharedWalletSelectionFormProps> = ({
  eligibleWallets,
  onCancel,
  onContinue,
  continueDisabled = false,
}) => {
  const formik = useFormikContext<SharedWalletDialogFormValues>();
  const selectedAdItems = getSelectedAdItemsMap(formik.values.sharedWallets);

  const [expandedWalletIds, setExpandedWalletIds] = useState<Record<string, boolean>>(() =>
    getInitialExpandedWalletIds(eligibleWallets),
  );

  const [visibleAdItem, setVisibleAdItem] = useState<AdItemMappingForSharedWallet | undefined>(
    () => eligibleWallets[0]?.adItemMapping?.[0] ?? undefined,
  );

  useEffect(() => {
    if (eligibleWallets.length > 0 && eligibleWallets[0]?.adItemMapping?.[0]) {
      setVisibleAdItem(eligibleWallets[0]?.adItemMapping?.[0]);
    }
  }, [eligibleWallets]);

  const handleAdItemSelectionChange = (adItemId: string, selected: boolean) => {
    updateAdItemSelection(formik, eligibleWallets, adItemId, selected);
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.selection_container}>
          {eligibleWallets.map(wallet => {
            const walletId = wallet.walletId as string;

            return (
              <EligibleSharedWalletGroup
                key={walletId}
                wallet={wallet}
                expansion={{
                  isExpanded: expandedWalletIds[walletId],
                  onToggle: () =>
                    setExpandedWalletIds(prev => ({
                      ...prev,
                      [walletId]: !prev[walletId],
                    })),
                }}
                adItemSelection={{
                  selectedAdItems,
                  activeAdItemId: visibleAdItem?.id ?? undefined,
                  onSelectionChange: handleAdItemSelectionChange,
                  onActivate: setVisibleAdItem,
                }}
              />
            );
          })}
        </div>
        <div className={styles.preview_container}>
          <AdItemPreviewCardForSharedWallet id={visibleAdItem?.id} />
        </div>
      </div>
      <div className={styles.footer}>
        <Button label="Cancel" onClick={onCancel} variant="text-only" size="small" />
        <Button label="Next - Create Shared Wallet" onClick={onContinue} size="small" disabled={continueDisabled} />
      </div>
    </div>
  );
};

export default SharedWalletSelectionForm;
