import { WalletRequest } from 'types';
import { Button, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import { RMNInput } from '@/components/input';
import styles from '../../../styles/fund-approval/dialogs/decline-desc-dialog.module.scss';

interface IWalletDeclineDescDialog {
  wallet?: WalletRequest;
  handleDialogClose: () => void;
}
const WalletDeclineDescDialog: React.FC<IWalletDeclineDescDialog> = props => {
  const { wallet, handleDialogClose } = props;
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="subtitle-semibold">Funding Request Denied</Typography>
        <CloseIcon onClick={handleDialogClose} />
      </div>
      <div className={styles.body_container}>
        <Field label="The following reasons were provided and was sent to the Advertiser:">
          <RMNInput
            multiline
            minRows={5}
            disabled
            fullWidth
            defaultValue="No Reasons Provided"
            value={wallet?.comment ?? 'No Reasons Provided'}
            classes={{
              root: styles.text_input,
            }}
          />
        </Field>
      </div>
      <div className={styles.footer_container}>
        <Button label="Close" variant="text-only" onClick={handleDialogClose} />
      </div>
    </div>
  );
};

export default WalletDeclineDescDialog;
