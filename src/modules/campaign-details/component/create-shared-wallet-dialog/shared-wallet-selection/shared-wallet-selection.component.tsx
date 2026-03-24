import React, { useState, useEffect } from 'react';
import { CarterCheckbox, Typography } from 'shyftlabs-dsl';
import { carterColors } from 'shyftlabs-dsl';
import { EligibleSharedWalletMapping } from 'types';
import SelectAllRow from '@/modules/campaigns/submodule/common/select-all-row/select-all-row.component';
import styles from './shared-wallet-selection.module.scss';

export interface SharedWalletSelectionProps {
  eligibleWallets: EligibleSharedWalletMapping[];
  selectedWallets: Record<string, boolean>;
  selectedAdItems: Record<string, boolean>;
  onWalletSelectionChange: (walletId: string, selected: boolean) => void;
  onAdItemSelectionChange: (adItemId: string, selected: boolean) => void;
  onSelectAllChange: (selected: boolean) => void;
}

const SharedWalletSelection: React.FC<SharedWalletSelectionProps> = ({
  eligibleWallets,
  selectedWallets,
  selectedAdItems,
  onWalletSelectionChange,
  onAdItemSelectionChange,
  onSelectAllChange,
}) => {
  const [selectAll, setSelectAll] = useState(false);

  const totalWallets = eligibleWallets.length;

  useEffect(() => {
    // Check if all wallets are selected OR if all ad items across all wallets are selected
    const allWalletsSelected =
      eligibleWallets.length > 0 && eligibleWallets.every(wallet => selectedWallets[wallet?.walletId ?? '']);
    const allAdItemsSelected =
      eligibleWallets.length > 0 &&
      eligibleWallets.every(wallet => wallet.adItemMapping?.every(item => selectedAdItems[item?.id ?? '']));

    setSelectAll(allWalletsSelected || allAdItemsSelected);
  }, [selectedWallets, selectedAdItems, eligibleWallets]);

  const handleSelectAllToggle = () => {
    const newSelectAll = !selectAll;
    setSelectAll(newSelectAll);
    onSelectAllChange(newSelectAll);
  };

  const handleWalletToggle = (walletId: string) => {
    const isSelected = !selectedWallets[walletId];
    onWalletSelectionChange(walletId, isSelected);
  };

  const handleAdItemToggle = (adItemId: string) => {
    const isSelected = !selectedAdItems[adItemId];
    onAdItemSelectionChange(adItemId, isSelected);
  };

  const isWalletSelected = (walletId: string) => selectedWallets[walletId] || false;
  const isAdItemSelected = (adItemId: string) => selectedAdItems[adItemId] || false;

  const isWalletPartiallySelected = (wallet: EligibleSharedWalletMapping) => {
    const selectedAdItemsInWallet = wallet.adItemMapping?.filter(item => selectedAdItems[item?.id ?? '']).length ?? 0;
    return selectedAdItemsInWallet > 0 && selectedAdItemsInWallet < (wallet.adItemMapping?.length ?? 0);
  };

  const areAllAdItemsSelected = (wallet: EligibleSharedWalletMapping) => {
    return wallet.adItemMapping?.every(item => selectedAdItems[item?.id ?? '']);
  };

  return (
    <div className={styles.container}>
      {/* Select All Section */}
      <SelectAllRow
        checked={selectAll}
        onCheckChange={handleSelectAllToggle}
        found={totalWallets}
        label={selectAll ? `${totalWallets} Wallet(s) Selected` : 'Select All'}
        foundLabel="Found Wallets:"
      />

      {/* Wallets List */}
      <div className={styles.wallets_container}>
        {eligibleWallets.map(wallet => (
          <div key={wallet.walletId} className={styles.wallet_section}>
            {/* Wallet Header */}
            <div className={styles.wallet_header}>
              <div className={styles.wallet_checkbox}>
                <CarterCheckbox
                  checked={isWalletSelected(wallet?.walletId ?? '') || areAllAdItemsSelected(wallet)}
                  indeterminate={
                    !isWalletSelected(wallet?.walletId ?? '') &&
                    !areAllAdItemsSelected(wallet) &&
                    isWalletPartiallySelected(wallet)
                  }
                  onChange={() => handleWalletToggle(wallet?.walletId ?? '')}
                />
                <Typography variant="body-large-semibold" color={carterColors['text-800']}>
                  {wallet?.walletName}
                </Typography>
              </div>
            </div>

            {/* Ad Items */}
            <div className={styles.ad_items_list}>
              {wallet.adItemMapping?.map(adItem => (
                <div key={adItem?.id ?? ''} className={styles.ad_item_row}>
                  <div className={styles.ad_item_content}>
                    <CarterCheckbox
                      checked={isAdItemSelected(adItem?.id ?? '')}
                      onChange={() => handleAdItemToggle(adItem?.id ?? '')}
                    />
                    <Typography
                      variant="body-medium"
                      color={isAdItemSelected(adItem?.id ?? '') ? carterColors['brand-600'] : carterColors['text-700']}
                    >
                      {adItem?.name}
                    </Typography>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SharedWalletSelection;
