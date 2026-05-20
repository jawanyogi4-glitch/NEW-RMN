import { AdItemMappingForSharedWallet, EligibleSharedWalletMapping } from 'types';
import { CarterCheckbox, carterColors, Typography } from 'shyftlabs-dsl';
import { ChevronDownIcon, ChevronRightIcon } from '@/lib/icons';
import styles from './eligible-shared-wallet-group.module.scss';

export interface EligibleSharedWalletGroupExpansion {
  isExpanded: boolean;
  onToggle: () => void;
}

export interface EligibleSharedWalletGroupAdItemSelection {
  selectedAdItems: Record<string, boolean>;
  activeAdItemId?: string;
  onSelectionChange: (adItemId: string, selected: boolean) => void;
  onActivate: (adItem: AdItemMappingForSharedWallet) => void;
}

interface EligibleSharedWalletGroupProps {
  wallet: EligibleSharedWalletMapping;
  expansion: EligibleSharedWalletGroupExpansion;
  adItemSelection: EligibleSharedWalletGroupAdItemSelection;
}

const EligibleSharedWalletGroup: React.FC<EligibleSharedWalletGroupProps> = ({
  wallet,
  expansion,
  adItemSelection,
}) => {
  const { isExpanded, onToggle } = expansion;
  const { selectedAdItems, activeAdItemId, onSelectionChange, onActivate } = adItemSelection;

  const selectedCount =
    wallet.adItemMapping?.filter(item => selectedAdItems[item?.id ?? '']).length ?? 0;

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.wallet_header}
        onClick={onToggle}
        aria-expanded={isExpanded}
      >
        <div className={styles.wallet_header_left}>
          <span className={styles.expand_icon} data-expanded={isExpanded}>
            <ChevronDownIcon size={18} color={carterColors['brand-600']} />
          </span>
          <Typography variant="body-medium" color={carterColors['brand-600']}>
            {wallet.walletName}
          </Typography>
        </div>
        <Typography variant="caption-regular" color={carterColors['brand-600']}>
          Selected: {selectedCount}
        </Typography>
      </button>
      {isExpanded && (
        <div className={styles.wallet_content}>
          {wallet.adItemMapping?.map(adItem => {
            if (!adItem?.id) return null;

            return (
              <button
                key={adItem.id}
                type="button"
                className={styles.ad_item_row}
                data-active={activeAdItemId === adItem.id}
                onClick={() => onActivate(adItem)}
              >
                <div className={styles.ad_item_row_content}>
                  <CarterCheckbox
                    id={`shared-wallet-ad-item-${adItem.id}`}
                    checked={Boolean(selectedAdItems[adItem.id])}
                    onClick={e => e.stopPropagation()}
                    onChange={({ target }) => onSelectionChange(adItem.id as string, target.checked)}
                  />
                  <Typography variant="body-medium" color={carterColors['brand-600']}>
                    {adItem?.name}
                  </Typography>
                </div>
                <span className={styles.preview_icon}>
                  <ChevronRightIcon size={18} color={carterColors['brand-600']} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EligibleSharedWalletGroup;
