import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFormik } from 'formik';
import { useRouter } from 'next/router';
import {
  Callout,
  FileUploadDropzone,
  MetricCard,
  RadioGroup,
  Select,
  TextField,
  Typography,
  carterColors,
  showSnackbar,
  Tooltip,
  type FileUploadItem,
} from 'carter-dsl';
import { Wallet as WalletType, WalletActionType, WalletBalanceInput, WalletPaymentMethod, WalletKind } from 'types';
import { formatCurrency, numericHelper, openUrlInNewTab, parseFileName } from '@/common/helpers';
import { WalletMangeActions, WalletMangeActionsAdvertisers } from '@/common/constants';
import ROUTES from '@/common/routes';
import { manageFundSchema } from '@/common/schemas/wallet-schema.yup';
import { ManageFundTitle, ManageFundTypes } from '@/services/wallet/interfaces/wallet.interfaces';
import WalletService from '@/services/wallet/wallet.service';
import { WALLET_PAYMENT_CREDIT_CARD_OPTION, WALLET_PAYMENT_OPTIONS } from '@/common/picker-options';
import useUser from '@/contexts/user-data/user-data.hook';
import { OFFSITE_STRIPE_SETUP_KEY, clearOffsiteWalletSession } from '@/modules/wallets/common/wallet.common';
import { useManageFundWallet } from '@/modules/wallets/wallet/helper/manage-fund.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { CarterDialog, useDialogActions } from '@/components/carter-dialog';
import { InfoIcon, Banknote, CircleDollarSign, WalletIcon as Wallet } from '@/lib/icons';
import { getTouchedFieldError } from '@/common/form-helper';
import { sanitizeAmount } from '../shared-wallet-details/helper/shared-wallet-details.helper';
import styles from './manage-fund.module.scss';

const CANCEL_ACTION_ID = 'cancel-manage-fund';
const SUBMIT_ACTION_ID = 'submit-manage-fund';

const ACTION_DESCRIPTIONS: Record<string, string> = {
  [ManageFundTypes.ADD]: 'Add money to this wallet to fund your campaigns.',
  [ManageFundTypes.TRANSFER]: 'Move money from this wallet to another one.',
};

const PAYMENT_DESCRIPTIONS: Record<string, string> = {
  [WalletPaymentMethod.Contract]: 'Funds loaded via a signed insertion order',
  [WalletPaymentMethod.CreditCard]: 'Pay securely using a credit or debit card',
};

export type IManageFundType = {
  open: boolean;
  activeWallet: WalletType;
  onClose: () => void;
  getAllWallets: () => void;
};

type ManageFundContentProps = Omit<IManageFundType, 'open'>;

const MetricLabel = ({ label, tooltip }: { label: string; tooltip: string }) => (
  <span className={styles.metric_label}>
    {label}
    <Tooltip title={tooltip}>
      <InfoIcon size={16} color={carterColors['text-secondary']} />
    </Tooltip>
  </span>
);

const ManageFundContent = ({ activeWallet, onClose, getAllWallets }: ManageFundContentProps) => {
  const router = useRouter();
  const { updateAction } = useDialogActions();
  const walletService = useMemo(() => new WalletService(), []);
  const { isPublisher } = useUser();
  const [downloadUrl, setDownloadUrl] = useState('');
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const submitHandlerRef = useRef<() => void>(() => undefined);
  const {
    paymentGateway: { creditCardEnabled, paymentGatewayType },
  } = useConfigs();

  const { walletList, hasNextPage, isLoading, handleSearch, handleScroll, totalCount } = useManageFundWallet(
    { sort: '+name', filters: { kinds: activeWallet.kind ? [activeWallet.kind] : undefined } },
    activeWallet.paymentMethod || undefined,
    isPublisher,
  );

  const isOnsiteWallet = activeWallet.kind === WalletKind.Onsite;
  const isLockedPaymentMethod = !isOnsiteWallet && Boolean(activeWallet.paymentMethod);
  const savedFundingSource = activeWallet.fundingSource || activeWallet.ioContractNumber || '';
  const hasSavedFundingSource = Boolean(savedFundingSource);

  const walletPaymentMethods = useMemo(() => {
    let availableMethods = [...WALLET_PAYMENT_OPTIONS];
    if (creditCardEnabled) {
      availableMethods.push(WALLET_PAYMENT_CREDIT_CARD_OPTION);
    }
    if (activeWallet.paymentMethod) {
      availableMethods = availableMethods.filter(option => option.value === activeWallet.paymentMethod);
    }
    if (isPublisher || !isOnsiteWallet) {
      return availableMethods;
    }
    return availableMethods.filter(option => option.value !== WalletPaymentMethod.Contract);
  }, [isPublisher, creditCardEnabled, activeWallet.paymentMethod, isOnsiteWallet]);

  const manageFundForm = useFormik<
    Omit<WalletBalanceInput, 'walletId'> & { walletId: string; activeWallet?: WalletType }
  >({
    initialValues: {
      actionType: '',
      amount: 0,
      fileUrl: '',
      paymentMethod: 'NONE',
      ioContractNumber: '',
      walletId: '',
      activeWallet,
    },
    validationSchema: manageFundSchema,
    onSubmit: async values => {
      try {
        const amount = sanitizeAmount(values.amount);

        if (!isOnsiteWallet && values.actionType === ManageFundTypes.ADD) {
          const isFirstOffsiteCreditCard =
            values.paymentMethod === WalletPaymentMethod.CreditCard && !hasSavedFundingSource;

          if (isFirstOffsiteCreditCard) {
            const setupResponse = await walletService.createOffsitePaymentSetup();
            const setup = setupResponse?.createOffsitePaymentSetup;

            if (!setup?.clientSecret || !setup?.intentId) {
              showSnackbar({ message: 'Failed to initialize card setup. Please try again.', type: 'error' });
              return;
            }

            clearOffsiteWalletSession();
            sessionStorage.setItem(
              OFFSITE_STRIPE_SETUP_KEY,
              JSON.stringify({
                clientSecret: setup.clientSecret,
                intentId: setup.intentId,
                amount: String(amount),
                walletId: activeWallet.id,
              }),
            );
            router.push({
              pathname: ROUTES.WALLET.OFFSITE_SETUP,
              query: { walletId: activeWallet.id },
            });
            return;
          }
        }

        const input: WalletBalanceInput = {
          ...values,
          paymentMethod:
            values.actionType === ManageFundTypes.TRANSFER ? WalletPaymentMethod.None : values.paymentMethod,
          actionType:
            values.paymentMethod === WalletPaymentMethod.Contract
              ? WalletActionType.FundsAddedWithLegalContract
              : values.actionType,
          amount,
          walletId: values.walletId || undefined,
        };
        if ((input as any).activeWallet) {
          delete (input as any).activeWallet;
        }
        await walletService.updateWalletBalance({
          id: activeWallet.id,
          walletBalanceInput: input,
        });
        showSnackbar({ message: 'Successfully updated', type: 'success' });
        getAllWallets();
        onClose();
      } catch (error: any) {
        showSnackbar({ message: error?.message || 'Unable to update wallet funds', type: 'error' });
      }
    },
  });

  const {
    touched,
    errors,
    values,
    handleChange,
    handleBlur,
    setFieldValue,
    setValues,
    isValid,
    dirty,
    handleSubmit,
    submitCount,
  } = manageFundForm;

  submitHandlerRef.current = () => handleSubmit();

  const handleFileRemove = async () => {
    try {
      const res = await walletService.deleteUploadedContract({ fileId: values.fileUrl as string });
      if (res?.deleteUploadedContract) {
        setFieldValue('fileUrl', '');
        setDownloadUrl('');
      }
    } catch (error) {
      showSnackbar({ message: (error as any)?.message, type: 'error' });
    }
  };

  const handleFileSelect = async (files: File[]) => {
    const selectedFile = files[0];
    if (!selectedFile) {
      return;
    }
    try {
      const MAX_FILE_SIZE = 30000; // 30MB in KB
      const fileSizeKiloBytes = selectedFile.size / 1024;
      if (fileSizeKiloBytes > MAX_FILE_SIZE) {
        showSnackbar({ message: 'File size should be less than 30 MB', type: 'error' });
        return;
      }
      const response = await walletService.uploadLegalContract(selectedFile);
      if (response) {
        setFieldValue('fileUrl', response?.signedUrl);
        setDownloadUrl(response?.downloadUrl);
      }
    } catch (error) {
      showSnackbar({ message: (error as any)?.message, type: 'error' });
    }
  };

  const walletActionOptions = useMemo(() => {
    const actions = isPublisher ? WalletMangeActions : WalletMangeActionsAdvertisers;
    return actions
      .filter(action => isOnsiteWallet || action.value !== ManageFundTypes.TRANSFER)
      .map(action => ({
        ...action,
        label: action.label,
        description: ACTION_DESCRIPTIONS[action.value],
      }));
  }, [isPublisher, isOnsiteWallet]);

  const paymentMethodOptions = useMemo(
    () =>
      walletPaymentMethods.map(option => ({
        value: option.value,
        label: option.value === WalletPaymentMethod.Contract ? 'IO / Legal contract' : option.label,
        description: PAYMENT_DESCRIPTIONS[option.value],
      })),
    [walletPaymentMethods],
  );
  const paymentMethodValue =
    values.paymentMethod && values.paymentMethod !== 'NONE' ? String(values.paymentMethod) : undefined;
  const selectedPaymentMethod = paymentMethodValue as WalletPaymentMethod | undefined;
  const savedFundingSourceLabel = `Saved card: •••• ${savedFundingSource}`;

  const walletCalculator = (amount: number, type: string) => {
    const result =
      type === ManageFundTypes.TRANSFER ? activeWallet.currentBalance - amount : activeWallet.currentBalance + amount;
    return Math.max(result, 0);
  };

  const projectedBalance = values.amount
    ? numericHelper(walletCalculator(Number(values.amount), values.actionType), {
        append: '$',
        trimTo: 5,
      })
    : '-';

  const submitCreditCardPayment = () => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/api/stripe/create-payment-intent`;
    const addHidden = (name: string, value: string) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    };
    addHidden('walletId', activeWallet.id);
    addHidden('amount', String(Number(values.amount)));
    addHidden('gatewayType', paymentGatewayType);
    document.body.appendChild(form);
    form.submit();
  };

  const isCreditCardFlow =
    isOnsiteWallet &&
    values.actionType === ManageFundTypes.ADD &&
    values.paymentMethod === WalletPaymentMethod.CreditCard;
  const canSubmit = isValid && dirty;

  useEffect(() => {
    updateAction(SUBMIT_ACTION_ID, {
      children: isCreditCardFlow ? 'Next' : 'Confirm',
      disabled: !canSubmit,
      onClick: () => {
        if (isCreditCardFlow) {
          setIsConfirmDialogOpen(true);
          return;
        }
        submitHandlerRef.current();
      },
    });
  }, [canSubmit, isCreditCardFlow, updateAction, values.amount, values.paymentMethod, values.actionType]);

  const uploadedFiles: FileUploadItem[] = values.fileUrl
    ? [
        {
          id: values.fileUrl as string,
          name: parseFileName(downloadUrl || (values.fileUrl as string)) || 'Contract',
          url: downloadUrl || (values.fileUrl as string),
          status: 'complete',
        },
      ]
    : [];

  const targetWallets = useMemo(
    () => (walletList || []).filter(wallet => wallet.id !== activeWallet.id),
    [walletList, activeWallet.id],
  );

  const targetWalletOptions = useMemo(
    () =>
      targetWallets.map(wallet => ({
        value: wallet.id,
        label: wallet.name || wallet.id,
      })),
    [targetWallets],
  );

  const [knownTargetWalletOptions, setKnownTargetWalletOptions] = useState<Array<{ value: string; label: string }>>([]);

  const handleTargetWalletChange = (selected?: string) => {
    setFieldValue('walletId', selected || '');
    if (!selected) {
      setKnownTargetWalletOptions([]);
      return;
    }
    const option =
      targetWalletOptions.find(item => item.value === selected) ||
      knownTargetWalletOptions.find(item => item.value === selected);
    if (option) {
      setKnownTargetWalletOptions([option]);
    }
  };

  const handleAmountChange = (raw: string) => {
    if (/^\d*(\.\d*)?$/.test(raw)) {
      setFieldValue('amount', raw);
    }
  };

  const amountError = getTouchedFieldError(touched, errors, 'amount');
  const paymentMethodError = getTouchedFieldError(touched, errors, 'paymentMethod');
  const lockedPaymentMethodDescription =
    selectedPaymentMethod === WalletPaymentMethod.Contract ? 'IO / Legal contract' : 'Credit card';

  const isFundAmountRequired =
    values.actionType === ManageFundTypes.TRANSFER ||
    (values.actionType === ManageFundTypes.ADD &&
      (values.paymentMethod === WalletPaymentMethod.CreditCard ||
        (!isOnsiteWallet && values.paymentMethod === WalletPaymentMethod.Contract)));

  return (
    <>
      <form className={styles.container} data-testid="manage-fund-modal" onSubmit={handleSubmit}>
        <div className={styles.metrics_row}>
          <MetricCard
            className={styles.metric_card}
            label={
              <MetricLabel
                label="Available Balance"
                tooltip={
                  isOnsiteWallet
                    ? 'The amount of fund that can be allocated to different ad items.'
                    : 'The amount of fund that can be allocated to different campaigns.'
                }
              />
            }
            value={formatCurrency(activeWallet.currentBalance)}
            variant="success"
            icon={<CircleDollarSign size={14} />}
            hideTrendIcon
          />
          <MetricCard
            className={styles.metric_card}
            label={
              <MetricLabel
                label="Projected Balance"
                tooltip="The expected available balance after the selected action."
              />
            }
            value={projectedBalance}
            variant="warning"
            icon={<Banknote size={14} />}
            hideTrendIcon
          />
        </div>

        <div className={styles.section}>
          <RadioGroup
            name="actionType"
            label={{ label: 'Actions' }}
            orientation="horizontal"
            variant="container"
            fullWidth
            value={values.actionType}
            options={walletActionOptions}
            onValueChange={newValue => {
              if (values.fileUrl) {
                handleFileRemove();
              }
              setKnownTargetWalletOptions([]);
              setValues(prev => ({
                ...prev,
                actionType: newValue,
                fileUrl: '',
                ioContractNumber: '',
                paymentMethod:
                  newValue !== ManageFundTypes.ADD ? WalletPaymentMethod.None : activeWallet.paymentMethod || '',
                amount: 0,
                walletId: '',
              }));
            }}
            validationState={touched.actionType && errors.actionType ? 'error' : 'none'}
            helperText={touched.actionType && errors.actionType ? String(errors.actionType) : undefined}
          />
        </div>

        {!!values.actionType && (
          <TextField
            data-testid="fund-amount"
            name="amount"
            label={{ label: ManageFundTitle[values.actionType] ?? ManageFundTitle.ADD, required: isFundAmountRequired }}
            placeholder="Enter amount"
            value={values.amount === 0 ? '' : String(values.amount)}
            onChange={event => handleAmountChange(event.target.value)}
            onBlur={handleBlur}
            trailingIcon={<span className={styles.currency_adornment}>USD</span>}
            validationState={amountError ? 'error' : 'none'}
            helperText={amountError}
          />
        )}

        {values.actionType === ManageFundTypes.TRANSFER && (
          <Select
            type="single"
            data-testid="fund-wallet-id"
            label={{ label: 'Select Target Wallet', required: true }}
            placeholder="Search for Target Wallet"
            value={values.walletId || ''}
            knownOptions={knownTargetWalletOptions}
            onValueChange={handleTargetWalletChange}
            validationState={errors.walletId ? 'error' : 'none'}
            helperText={errors.walletId ? String(errors.walletId) : undefined}
            // carter-dsl: SelectList conflicts with HTMLInputElement.list on TextFieldProps
            list={
              {
                options: targetWalletOptions,
                totalCount,
                loading: isLoading,
                onSearch: handleSearch,
                onLoadMore: hasNextPage ? handleScroll : undefined,
              } as never
            }
          />
        )}

        {values.actionType === ManageFundTypes.ADD && (
          <div className={styles.section}>
            {isLockedPaymentMethod && <Callout title="Payment Method" description={lockedPaymentMethodDescription} />}
            {!isLockedPaymentMethod && paymentMethodOptions.length > 0 && (
              <RadioGroup
                name="paymentMethod"
                label={{ label: 'Payment Method' }}
                orientation="horizontal"
                variant="container"
                fullWidth
                value={paymentMethodValue}
                options={paymentMethodOptions}
                onValueChange={value => setFieldValue('paymentMethod', value)}
                validationState={paymentMethodError ? 'error' : 'none'}
                helperText={paymentMethodError}
              />
            )}
            {!isLockedPaymentMethod && paymentMethodOptions.length === 0 && (
              <Callout
                title="No Payment Method Available"
                description="Contact your admin to enable funding options."
              />
            )}

            {!isOnsiteWallet && selectedPaymentMethod === WalletPaymentMethod.CreditCard && hasSavedFundingSource && (
              <Callout title="Saved funding source" description={savedFundingSourceLabel} />
            )}

            {values.paymentMethod === WalletPaymentMethod.Contract && (
              <>
                <TextField
                  data-testid="ioContractNumber"
                  name="ioContractNumber"
                  label={{ label: 'Contract Number', required: true }}
                  placeholder="IO contract number (e.g IO-2026-0099)"
                  value={values.ioContractNumber as string}
                  onChange={handleChange}
                  validationState={touched.ioContractNumber && errors.ioContractNumber ? 'error' : 'none'}
                  helperText={
                    touched.ioContractNumber && errors.ioContractNumber ? String(errors.ioContractNumber) : undefined
                  }
                />
                <FileUploadDropzone
                  accept=".pdf,.docx"
                  files={uploadedFiles}
                  label={{
                    label: 'Upload contract',
                    description: 'Supports .PDF or .word formats',
                  }}
                  errorMessage={submitCount > 0 && errors.fileUrl ? String(errors.fileUrl) : undefined}
                  onFileSelect={handleFileSelect}
                  onRemoveFile={() => {
                    handleFileRemove();
                  }}
                  onPreview={downloadUrl ? () => openUrlInNewTab(downloadUrl) : undefined}
                />
              </>
            )}
          </div>
        )}
      </form>

      <CarterDialog
        open={isConfirmDialogOpen}
        testId="confirm-funds-dailog"
        onClose={() => setIsConfirmDialogOpen(false)}
        title="Adding funds to your wallet?"
        variant="warning"
        icon={<InfoIcon />}
        width="sm"
        actions={[
          {
            id: 'cancel-credit-card-fund',
            children: 'Cancel',
            variant: 'secondary',
          },
          {
            id: 'confirm-credit-card-fund',
            children: 'Yes, Proceed',
            variant: 'primary',
            onClick: submitCreditCardPayment,
          },
        ]}
      >
        <Typography variant="body-medium" color={carterColors['text-secondary']}>
          Please confirm to proceed with the transaction.
        </Typography>
      </CarterDialog>
    </>
  );
};

const ManageFund = ({ open, onClose, activeWallet, getAllWallets }: IManageFundType) => {
  if (!activeWallet) {
    return null;
  }

  const isOnsiteWallet = activeWallet.kind === WalletKind.Onsite;

  return (
    <CarterDialog
      open={open}
      testId="manage-fund-drawer"
      onClose={onClose}
      width="lg"
      icon={<Wallet size={20} />}
      title="Manage Fund"
      description={
        isOnsiteWallet
          ? 'Add money to this wallet or transfer it to another.'
          : 'Add money to this wallet to fund your campaigns.'
      }
      closeOnAction={false}
      actions={[
        {
          id: CANCEL_ACTION_ID,
          children: 'Cancel',
          variant: 'secondary',
          onClick: onClose,
        },
        {
          id: SUBMIT_ACTION_ID,
          testId: 'submit-button',
          children: 'Confirm',
          variant: 'primary',
          disabled: true,
        },
      ]}
    >
      <ManageFundContent
        key={activeWallet.id}
        activeWallet={activeWallet}
        onClose={onClose}
        getAllWallets={getAllWallets}
      />
    </CarterDialog>
  );
};

export default ManageFund;
