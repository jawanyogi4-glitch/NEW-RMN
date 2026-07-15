import React, { useMemo, useRef, useState } from 'react';
import { Formik, FormikProps } from 'formik';
import { EligibleSharedWalletMapping } from 'types';
import { WalletIcon } from '@/lib/icons';
import { SharedWalletDetailFormSchema } from '@/common/schemas/shared-wallet-schema.yup';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import WalletService from '@/services/wallet/wallet.service';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import SharedWalletDetailsForm from './shared-wallet-details-form/shared-wallet-details-form.component';
import styles from './shared-wallet-dialog.module.scss';
import SharedWalletSelectionForm from './shared-wallet-selection-form/shared-wallet-selection-form.component';
import {
  buildInitialFormValues,
  getSelectedEligibleWallets,
  getSubmitPayload,
  hasAnySelection,
  hasValidSelection,
  pruneToSelectedWallets,
  restoreAllEligibleWallets,
  SharedWalletDialogFormValues,
} from './shared-wallet-form.utils';

export interface SharedWalletDialogProps {
  onClose: () => void;
  onComplete: () => void;
  eligibleWallets: EligibleSharedWalletMapping[];
}

enum DialogStep {
  SELECTION = 'selection',
  CONFIGURATION = 'configuration',
}

const SharedWalletDialog: React.FC<SharedWalletDialogProps> = ({ onClose, onComplete, eligibleWallets }) => {
  const [currentStep, setCurrentStep] = useState<DialogStep>(DialogStep.SELECTION);

  const formikRef = useRef<FormikProps<SharedWalletDialogFormValues>>(null);
  const walletService = useMemo(() => new WalletService(), []);

  const initialValues = useMemo(() => buildInitialFormValues(eligibleWallets), [eligibleWallets]);

  const handleReset = () => {
    setCurrentStep(DialogStep.SELECTION);
    formikRef.current?.resetForm({ values: buildInitialFormValues(eligibleWallets) });
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async (values: SharedWalletDialogFormValues) => {
    try {
      const response = await walletService.bulkCreateSharedWallet(getSubmitPayload(values));
      if (response?.bulkCreateSharedWallets?.length) {
        showAlert({
          title: 'Your ad items are now linked under a shared wallet.',
          variant: 'success',
        });
        onComplete();
      }
    } catch (error) {
      logger.error('Failed to create shared wallet:', error);
    }
  };

  return (
    <Formik
      innerRef={formikRef}
      initialValues={initialValues}
      validationSchema={currentStep === DialogStep.CONFIGURATION ? SharedWalletDetailFormSchema : undefined}
      onSubmit={handleSubmit}
      enableReinitialize
    >
      {formik => {
        const selectedEligibleWallets = getSelectedEligibleWallets(eligibleWallets, formik.values.sharedWallets);
        const canContinue =
          hasAnySelection(formik.values.sharedWallets) &&
          hasValidSelection(eligibleWallets, formik.values.sharedWallets);

        const handleSelectionContinue = () => {
          formik.setValues(pruneToSelectedWallets(formik.values));
          setCurrentStep(DialogStep.CONFIGURATION);
          formik.validateForm();
        };

        return (
          <div className={styles.container}>
            <FormHeaderSnippet
              icon={<WalletIcon />}
              title="Add New Shared Wallet"
              subTitle="Choose Ad Items to add to a Shared Wallet"
            />

            {currentStep === DialogStep.SELECTION && (
              <SharedWalletSelectionForm
                eligibleWallets={eligibleWallets}
                onCancel={handleClose}
                onContinue={handleSelectionContinue}
                continueDisabled={!canContinue}
              />
            )}

            {currentStep === DialogStep.CONFIGURATION && (
              <SharedWalletDetailsForm
                selectedWallets={selectedEligibleWallets}
                onCancel={handleClose}
                onBack={() => {
                  formik.setValues(restoreAllEligibleWallets(formik.values, eligibleWallets));
                  setCurrentStep(DialogStep.SELECTION);
                }}
              />
            )}
          </div>
        );
      }}
    </Formik>
  );
};

export default SharedWalletDialog;
