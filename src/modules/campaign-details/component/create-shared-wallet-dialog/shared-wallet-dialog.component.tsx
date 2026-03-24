import React, { useState, useMemo, useRef } from 'react';
import { Formik, FormikProps } from 'formik';
import { Button } from 'shyftlabs-dsl';
import {
  BulkCreateSharedWalletsMutationVariables,
  EligibleSharedWalletMapping,
  SectionType,
  SharedWalletInput,
  StatusType,
} from 'types';
import { Dialog } from '@/lib/material-ui';
import { WalletIcon } from '@/lib/icons';
import { SharedWalletDetailFormSchema } from '@/common/schemas/shared-wallet-schema.yup';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import SuccessDialog from '@/components/success-dialog/success-dialog.component';
import WalletService from '@/services/wallet/wallet.service';
import logger from '@/common/logger';
import SharedWalletSelection from './shared-wallet-selection/shared-wallet-selection.component';
import SharedWalletDetailsForm from './shared-wallet-details-form/shared-wallet-details-form.component';
import styles from './shared-wallet-dialog.module.scss';

export interface SharedWalletDialogProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  eligibleWallets: EligibleSharedWalletMapping[];
}

enum DialogStep {
  SELECTION = 'selection',
  CONFIGURATION = 'configuration',
  SUCCESS = 'success',
}

const SharedWalletDialog: React.FC<SharedWalletDialogProps> = ({ open, onClose, onComplete, eligibleWallets }) => {
  const [currentStep, setCurrentStep] = useState<DialogStep>(DialogStep.SELECTION);
  const [selectedWallets, setSelectedWallets] = useState<Record<string, boolean>>({});
  const [selectedAdItems, setSelectedAdItems] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const formikRef = useRef<FormikProps<BulkCreateSharedWalletsMutationVariables>>(null);
  const walletService = useMemo(() => new WalletService(), []);

  const selectedWalletsList = useMemo(() => {
    return eligibleWallets.filter(
      wallet =>
        selectedWallets[wallet?.walletId ?? ''] || wallet.adItemMapping?.some(item => selectedAdItems[item?.id ?? '']),
    );
  }, [eligibleWallets, selectedWallets, selectedAdItems]);

  const handleReset = () => {
    setCurrentStep(DialogStep.SELECTION);
    setSelectedWallets({});
    setSelectedAdItems({});
    setIsLoading(false);
  };

  const handleClose = () => {
    handleReset();
    if (currentStep === DialogStep.SUCCESS) {
      onComplete();
    } else {
      onClose();
    }
  };

  const handleWalletSelectionChange = (walletId: string, selected: boolean) => {
    setSelectedWallets(prev => ({
      ...prev,
      [walletId]: selected,
    }));

    // Auto-select/deselect all ad items in the wallet
    const wallet = eligibleWallets.find(w => w.walletId === walletId);
    if (wallet) {
      const newSelectedAdItems = { ...selectedAdItems };
      wallet.adItemMapping?.forEach(item => {
        newSelectedAdItems[item?.id ?? ''] = selected;
      });
      setSelectedAdItems(newSelectedAdItems);
    }
  };

  const handleAdItemSelectionChange = (adItemId: string, selected: boolean) => {
    setSelectedAdItems(prev => ({
      ...prev,
      [adItemId]: selected,
    }));
  };

  const handleSelectAllChange = (selected: boolean) => {
    const newSelectedWallets: Record<string, boolean> = {};
    const newSelectedAdItems: Record<string, boolean> = {};

    eligibleWallets.forEach(wallet => {
      newSelectedWallets[wallet?.walletId ?? ''] = selected;
      wallet.adItemMapping?.forEach(item => {
        newSelectedAdItems[item?.id ?? ''] = selected;
      });
    });

    setSelectedWallets(newSelectedWallets);
    setSelectedAdItems(newSelectedAdItems);
  };

  const handleSelectionContinue = () => {
    setCurrentStep(DialogStep.CONFIGURATION);
    setIsFormValid(false); // Reset form validity when entering Step 2
  };

  const generateFormInitialValues = (): BulkCreateSharedWalletsMutationVariables => {
    const sharedWallets: Array<SharedWalletInput> = selectedWalletsList.map(wallet => ({
      name: '',
      walletId: wallet?.walletId ?? '',
      adItemIds:
        wallet?.adItemMapping?.filter(item => selectedAdItems[item?.id ?? '']).map(item => item?.id ?? '') ?? [],
      status: StatusType.Active,
    }));

    return { sharedWallets, sectionType: SectionType.Campaign };
  };

  const handleSubmit = async (values: BulkCreateSharedWalletsMutationVariables) => {
    try {
      setIsLoading(true);
      const response = await walletService.bulkCreateSharedWallet(values);
      if (response?.bulkCreateSharedWallets?.length) {
        setCurrentStep(DialogStep.SUCCESS);
      }
    } catch (error) {
      logger.error('Failed to create shared wallet:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const hasSelectedItems = useMemo(() => {
    return Object.values(selectedWallets).some(Boolean) || Object.values(selectedAdItems).some(Boolean);
  }, [selectedWallets, selectedAdItems]);

  const hasValidSelection = useMemo(() => {
    // Check if all wallets with selected ad items have at least 2 selected ad items
    // Wallets with 0 selected items are considered valid (ignored)
    const walletsWithSelectedItems = eligibleWallets.filter(wallet => {
      const selectedAdItemsInWallet = wallet.adItemMapping?.filter(item => selectedAdItems[item?.id ?? '']).length ?? 0;
      return selectedAdItemsInWallet > 0; // Only consider wallets with at least 1 selected item
    });

    // If no wallets have any selected items, it's invalid
    if (walletsWithSelectedItems.length === 0) {
      return false;
    }

    // All wallets with selected items must have at least 1 selected items
    const allWalletsValid = walletsWithSelectedItems.every(wallet => {
      const selectedAdItemsInWallet = wallet.adItemMapping?.filter(item => selectedAdItems[item?.id ?? '']).length ?? 0;
      return selectedAdItemsInWallet >= 1;
    });

    return allWalletsValid;
  }, [eligibleWallets, selectedAdItems]);

  const renderDialogHeader = () => (
    <div className={styles.dialog_header}>
      <div className={styles.header_content}>
        <FormHeaderSnippet
          icon={<WalletIcon size={20} />}
          title="Add New Shared Wallet"
          subTitle="Choose Ad Items to add to a Shared Wallet"
          borderBottom={false}
          noPadding={true}
        />
      </div>
      {currentStep !== DialogStep.SUCCESS && (
        <div className={styles.header_actions}>
          <Button
            variant="text-only"
            size="small"
            onClick={handleClose}
            className={styles.cancel_button}
            label="Cancel"
          />
          {currentStep === DialogStep.SELECTION && (
            <Button
              variant="primary"
              size="small"
              onClick={handleSelectionContinue}
              disabled={!hasSelectedItems || !hasValidSelection}
              className={styles.create_button}
              label="Create"
            />
          )}
          {currentStep === DialogStep.CONFIGURATION && (
            <Button
              variant="primary"
              size="small"
              onClick={() => {
                if (formikRef.current) {
                  formikRef.current.handleSubmit();
                }
              }}
              disabled={isLoading || !isFormValid}
              className={styles.create_button}
              label={isLoading ? 'Creating...' : 'Create'}
            />
          )}
        </div>
      )}
    </div>
  );

  const renderDialogContent = () => {
    switch (currentStep) {
      case DialogStep.SELECTION:
        return (
          <SharedWalletSelection
            eligibleWallets={eligibleWallets}
            selectedWallets={selectedWallets}
            selectedAdItems={selectedAdItems}
            onWalletSelectionChange={handleWalletSelectionChange}
            onAdItemSelectionChange={handleAdItemSelectionChange}
            onSelectAllChange={handleSelectAllChange}
          />
        );

      case DialogStep.CONFIGURATION:
        return (
          <Formik
            initialValues={
              generateFormInitialValues() as { sharedWallets: Array<SharedWalletInput>; sectionType: SectionType }
            }
            validationSchema={SharedWalletDetailFormSchema}
            onSubmit={handleSubmit}
            enableReinitialize
          >
            {formikProps => {
              // Use callback ref to avoid readonly error
              if (formikRef.current !== formikProps) {
                (formikRef as any).current = formikProps;
              }

              return (
                <SharedWalletDetailsForm
                  selectedWallets={selectedWalletsList}
                  formik={
                    formikProps as unknown as FormikProps<{
                      sharedWallets: Array<SharedWalletInput & { sectionType: string }>;
                    }>
                  }
                  onValidityChange={setIsFormValid}
                />
              );
            }}
          </Formik>
        );

      case DialogStep.SUCCESS:
        return (
          <SuccessDialog
            title="Shared Wallet Created!"
            message="Your ad items are now linked under a shared wallet. We'll keep an eye on performance and help make the most of your budget, automatically!"
            onClose={handleClose}
          />
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth className={styles.dialog}>
      <div className={styles.dialog_content}>
        {currentStep === DialogStep.SUCCESS ? (
          renderDialogContent()
        ) : (
          <div className={styles.dialog_container}>
            {renderDialogHeader()}
            <div className={styles.dialog_body}>{renderDialogContent()}</div>
          </div>
        )}
      </div>
    </Dialog>
  );
};

export default SharedWalletDialog;
