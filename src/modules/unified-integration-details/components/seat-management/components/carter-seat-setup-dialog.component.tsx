import { Checkbox } from 'carter-dsl';
import { useDialogActions } from '@/components/carter-dialog';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from '../seat-management.module.scss';

export const ACTIVATE_CARTER_SEAT_ACTION_ID = 'activate-carter-seat';

export const CarterSeatSetupContent = () => {
  const { updateAction } = useDialogActions();
  const { termsAndConditionCarterSeat } = useConfigs();

  return (
    <div className={styles.carter_seat_dialog_body}>
      <div className={styles.carter_seat_pdf_container}>
        <iframe
          title="Carter seat terms and conditions"
          className={styles.carter_seat_iframe}
          src={termsAndConditionCarterSeat}
        />
      </div>
      <div className={styles.carter_seat_terms_section}>
        <Checkbox
          id="carter-seat-terms"
          label="I have read and accepted the Terms & Conditions to use the Carter Seat."
          onCheckedChange={checked => {
            updateAction(ACTIVATE_CARTER_SEAT_ACTION_ID, { disabled: !checked });
          }}
        />
      </div>
    </div>
  );
};
