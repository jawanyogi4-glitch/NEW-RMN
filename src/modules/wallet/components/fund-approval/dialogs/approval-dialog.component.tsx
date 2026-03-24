import { useState } from 'react';
import { WalletRequest } from 'types';
import { Button, CarterCheckbox, Typography } from 'shyftlabs-dsl';
import { CheckIcon } from '@/lib/icons';
import { numericHelper } from '@/common/helpers';
import styles from '../../../styles/fund-approval/dialogs/approval-dialog.module.scss';

interface IWalletApprovalDialog {
  wallet?: WalletRequest;
  handleDialogClose: () => void;
  handleWalletApprove: () => void;
}

const WalletApprovalDialog: React.FC<IWalletApprovalDialog> = props => {
  const { wallet, handleDialogClose, handleWalletApprove } = props;
  const [isConsentGiven, setIsConsentGiven] = useState<boolean>(false);
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.check_wrapper}>
          <CheckIcon size={16} color="#ffffff" />
        </div>
        <Typography variant="subtitle-semibold">Approving Fund Request</Typography>
      </div>
      <div className={styles.body_container}>
        <Typography>
          This Request will be approved and the stated amount will be added to the Wallet. Do you wish to{' '}
          <strong>approve it?</strong>
        </Typography>
        <CarterCheckbox
          checked={isConsentGiven}
          onChange={({ target }) => setIsConsentGiven(target.checked)}
          label={`I Confirm the amount adding is ${numericHelper(wallet?.pendingBalance ?? '', {
            append: '$',
            trimTo: 5,
          })}`}
        />
      </div>
      <div className={styles.footer_container}>
        <Button label="Cancel" variant="text-only" onClick={handleDialogClose} />
        <Button
          data-testid="approve-fund-button"
          label="Yes, Approve"
          variant="primary"
          disabled={!isConsentGiven}
          onClick={handleWalletApprove}
        />
      </div>
    </div>
  );
};

export default WalletApprovalDialog;
