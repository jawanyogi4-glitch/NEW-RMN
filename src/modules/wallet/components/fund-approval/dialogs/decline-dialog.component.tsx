import { useState } from 'react';
import { WalletRequest } from 'types';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { CloseCircleIcon, CloseIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import { colors } from '@/lib/material-ui/theme';
import { RMNInput } from '@/components/input';
import styles from '../../../styles/fund-approval/dialogs/decline-dialog.module.scss';

interface IWalletDeclineDialog {
  wallet?: WalletRequest;
  handleDialogClose: () => void;
  handleWalletDecline: (reason?: string) => void;
}
const WalletDeclineDialog: React.FC<IWalletDeclineDialog> = props => {
  const { handleDialogClose, handleWalletDecline } = props;
  const [declineReason, setDeclineReason] = useState<string>();
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.title_wrapper}>
          <CloseCircleIcon size={24} color={colors.red400} />
          <Typography variant="subtitle-semibold">Declining Fund Request</Typography>
        </div>
        <CloseIcon className={styles.close_icon} onClick={handleDialogClose} />
      </div>
      <Field label="Please provide reasons for the decline, it will be sent to the Wallet Owner">
        <RMNInput multiline minRows={5} fullWidth onChange={({ target }) => setDeclineReason(target.value)} />
      </Field>
      <div className={styles.footer_container}>
        <Button
          label="Decline without comment"
          variant="text-only"
          style={{
            color: carterColors['grey-900'],
          }}
          onClick={() => handleWalletDecline()}
        />
        <Button
          label="Decline Request"
          variant="primary"
          style={{
            backgroundColor: carterColors['red-700'],
            borderColor: carterColors['red-700'],
          }}
          disabled={!declineReason}
          onClick={() => handleWalletDecline(declineReason)}
        />
      </div>
    </div>
  );
};

export default WalletDeclineDialog;
