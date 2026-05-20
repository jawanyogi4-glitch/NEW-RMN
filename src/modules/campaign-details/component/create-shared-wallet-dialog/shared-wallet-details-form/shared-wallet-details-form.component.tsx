import React from 'react';
import { Field, FieldArray, useFormikContext } from 'formik';
import { Typography, CarterInput, Chips, Button, carterColors } from 'shyftlabs-dsl';
import { EligibleSharedWalletMapping } from 'types';
import FieldComponent from '@/components/field/field.component';
import { SharedWalletDialogFormValues } from '../shared-wallet-form.utils';
import styles from './shared-wallet-details-form.module.scss';

export interface SharedWalletDetailsFormProps {
  selectedWallets: EligibleSharedWalletMapping[];
  onCancel: () => void;
  onBack: () => void;
}

const SharedWalletDetailsForm: React.FC<SharedWalletDetailsFormProps> = ({ selectedWallets, onCancel, onBack }) => {
  const formik = useFormikContext<SharedWalletDialogFormValues>();
  const wallets = formik.values.sharedWallets.filter(walletData => walletData.adItemIds.length > 0);

  const getAdItemName = (walletId: string, adItemId: string): string => {
    const wallet = selectedWallets.find(w => w.walletId === walletId);
    const adItem = wallet?.adItemMapping?.find(item => item?.id === adItemId.toString());
    return adItem?.name || '';
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <FieldArray name="sharedWallets">
          {() => (
            <div className={styles.wallets_container}>
              {wallets.map((walletData, walletIndex) => {
                const originalWallet = selectedWallets.find(w => w.walletId === walletData.walletId);
                const actualIndex = formik.values.sharedWallets.findIndex(w => w.walletId === walletData.walletId);
                const totalAdItems = originalWallet?.adItemMapping?.length ?? 0;
                const selectedCount = walletData.adItemIds.length;

                return (
                  <div key={walletData.walletId} className={styles.wallet_section}>
                    <div className={styles.wallet_header}>
                      <Typography variant="body-semibold" color={carterColors['text-900']}>
                        Shared Wallet {walletIndex + 1}
                      </Typography>
                    </div>

                    <div className={styles.wallet_form_section}>
                      <div className={styles.form_row}>
                        <FieldComponent label="Shared Wallet Name" className={styles.form_field} fullWidth>
                          <Field name={`sharedWallets.${actualIndex}.name`}>
                            {({ field, meta }: any) => (
                              <CarterInput
                                {...field}
                                placeholder="Enter shared wallet name"
                                error={meta.touched && !!meta.error}
                                errorMessage={meta.touched && meta.error ? meta.error : ''}
                                onBlur={(e: any) => {
                                  field.onBlur(e);
                                  formik.setFieldTouched(`sharedWallets.${actualIndex}.name`, true);
                                }}
                                onChange={(e: any) => {
                                  field.onChange(e);
                                  if (!meta.touched) {
                                    formik.setFieldTouched(`sharedWallets.${actualIndex}.name`, true);
                                  }
                                }}
                              />
                            )}
                          </Field>
                        </FieldComponent>

                        <FieldComponent label="Parent Wallet Name" className={styles.form_field} fullWidth>
                          <CarterInput value={originalWallet?.walletName ?? ''} disabled />
                        </FieldComponent>
                      </div>

                      <div className={styles.ad_items_field}>
                        <div className={styles.selection_meta}>
                          <Typography variant="body-regular" color={carterColors['text-500']}>
                            Selected Ad Items
                          </Typography>
                          <span className={styles.meta_dot} />
                          <Typography variant="body-regular" color={carterColors['text-800']}>
                            {selectedCount}/{totalAdItems} Selected
                          </Typography>
                        </div>
                        <Chips
                          options={walletData.adItemIds}
                          getLabel={adItemId => getAdItemName(walletData.walletId, adItemId)}
                          className={styles.chip_list}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </FieldArray>
      </div>

      <div className={styles.footer}>
        <Button label="Cancel" onClick={onCancel} variant="text-only" size="small" />
        <Button label="Back - Select Ad Items" onClick={onBack} variant="tertiary" size="small" />
        <Button
          label="Create Shared Wallet"
          onClick={() => formik.submitForm()}
          size="small"
          disabled={formik.isSubmitting}
        />
      </div>
    </div>
  );
};

export default SharedWalletDetailsForm;
