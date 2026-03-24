import React, { useEffect } from 'react';
import { Field, FieldArray, FormikProps } from 'formik';
import { Typography, CarterInput, Chips } from 'shyftlabs-dsl';
import { carterColors } from 'shyftlabs-dsl';
import { EligibleSharedWalletMapping, SharedWalletInput } from 'types';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import styles from './shared-wallet-details-form.module.scss';

export interface SharedWalletDetailsFormProps {
  selectedWallets: EligibleSharedWalletMapping[];
  formik: FormikProps<{ sharedWallets: Array<SharedWalletInput & { sectionType: string }> }>;
  onValidityChange?: (isValid: boolean) => void;
}

const SharedWalletDetailsForm: React.FC<SharedWalletDetailsFormProps> = ({
  selectedWallets,
  formik,
  onValidityChange,
}) => {
  const wallets = formik.values.sharedWallets.filter(walletData => walletData.adItemIds.length > 0);
  // Track form validity changes
  useEffect(() => {
    if (onValidityChange) {
      // Check if all shared wallet names are filled and valid
      const hasValidNames = formik.values.sharedWallets.every(wallet => wallet.name && wallet.name.trim().length > 0);
      // Check if all wallets have at least 2 ad items
      const hasValidAdItems = formik.values.sharedWallets.every(wallet => wallet.adItemIds.length >= 1);
      const isFormValid = formik.isValid && hasValidNames && hasValidAdItems && Object.keys(formik.errors).length === 0;
      onValidityChange(isFormValid);
    }
  }, [formik.isValid, formik.values, formik.errors, onValidityChange]);

  const handleRemoveAdItem = (walletIndex: number, adItemId: string) => {
    const currentWallet = formik.values.sharedWallets[walletIndex];
    const updatedAdItems = currentWallet.adItemIds.filter(id => id !== adItemId);

    if (updatedAdItems.length === 0) {
      // Remove the entire wallet if no ad items are left
      const updatedWallets = formik.values.sharedWallets.filter((_, index) => index !== walletIndex);
      formik.setFieldValue('sharedWallets', updatedWallets);
    } else {
      // Just update the ad items for this wallet
      formik.setFieldValue(`sharedWallets.${walletIndex}.adItemIds`, updatedAdItems);
    }
  };

  const getAdItemName = (walletId: string, adItemId: string): string => {
    const wallet = selectedWallets.find(w => w.walletId === walletId);
    const adItem = wallet?.adItemMapping?.find(item => item?.id === adItemId.toString());
    return adItem?.name || '';
  };

  return (
    <div className={styles.container}>
      <FieldArray name="sharedWallets">
        {() => (
          <div className={styles.wallets_container}>
            {wallets.length === 0 && (
              <div className={styles.wallet_form_section}>
                <WarningBar label="No eligible ad items or wallets are selected" variant="warning" />
              </div>
            )}
            {wallets
              .filter(walletData => walletData.adItemIds.length > 0)
              .map((walletData, _walletIndex) => {
                const originalWallet = selectedWallets.find(w => w.walletId === walletData.walletId);
                const actualIndex = formik.values.sharedWallets.findIndex(w => w.walletId === walletData.walletId);

                return (
                  <div key={walletData.walletId} className={styles.wallet_section}>
                    {/* Wallet Header */}
                    <div className={styles.wallet_header}>
                      <Typography variant="body-semibold" color={carterColors['text-600']}>
                        {originalWallet?.walletName}
                      </Typography>
                    </div>

                    {/* Wallet Form Section */}
                    <div className={styles.wallet_form_section}>
                      <div className={styles.form_group}>
                        {/* Shared Wallet Name Input */}
                        <div className={styles.input_group}>
                          <div className={styles.input_label}>
                            <Typography variant="body-regular" color={carterColors['text-800']}>
                              Enter Shared Wallet Name
                            </Typography>
                          </div>
                          <Field name={`sharedWallets.${actualIndex}.name`}>
                            {({ field, meta }: any) => (
                              <CarterInput
                                {...field}
                                placeholder="Enter shared wallet name"
                                className={styles.text_input}
                                error={meta.touched && !!meta.error}
                                errorMessage={meta.touched && meta.error ? meta.error : ''}
                                onBlur={(e: any) => {
                                  field.onBlur(e);
                                  // Mark field as touched to show validation
                                  formik.setFieldTouched(`sharedWallets.${actualIndex}.name`, true);
                                }}
                                onChange={(e: any) => {
                                  field.onChange(e);
                                  // Mark field as touched when user starts typing
                                  if (!meta.touched) {
                                    formik.setFieldTouched(`sharedWallets.${actualIndex}.name`, true);
                                  }
                                }}
                              />
                            )}
                          </Field>
                        </div>

                        {/* Ad Items Chips */}
                        <div className={styles.chips_container}>
                          <Chips
                            options={walletData.adItemIds}
                            getLabel={adItemId => getAdItemName(walletData.walletId, adItemId)}
                            onRemove={adItemId => handleRemoveAdItem(actualIndex, adItemId)}
                            className={styles.chip_list}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </FieldArray>
    </div>
  );
};

export default SharedWalletDetailsForm;
