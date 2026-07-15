import React, { ChangeEvent, useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { Wallet, WalletActionType, WalletBalanceInput, WalletPaymentMethod } from 'types';
import {
  CarterInput,
  Button as CarterButton,
  TabularAutocomplete,
  CarterRadioGroup as RadioGroup,
  Typography,
} from 'shyftlabs-dsl';
import { CloseIcon, InfoIcon } from '@/lib/icons';
import { formatCurrency, numericHelper } from '@/common/helpers';
import Field from '@/components/field/field.component';
import { WalletMangeActions, WalletMangeActionsAdvertisers } from '@/common/constants';
import { manageFundSchema } from '@/common/schemas/wallet-schema.yup';
import { ManageFundTitle, ManageFundTypes } from '@/services/wallet/interfaces/wallet.interfaces';
import WalletService from '@/services/wallet/wallet.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { WALLET_PAYMENT_CREDIT_CARD_OPTION, WALLET_PAYMENT_OPTIONS } from '@/common/picker-options';
import FileUploadButton from '@/components/button/file-upload.component';
import useUser from '@/contexts/user-data/user-data.hook';
import { colors } from '@/lib/material-ui/theme';
import useDialog from '@/contexts/dialog/dialog.hook';
import { useManageFundWallet } from '@/modules/wallet/helpers/manage-fund.helper';

import { getFundColumns } from '@/modules/wallet/components/fund-approval/fund-columns.helper';
import PageHeader from '@/components/page-header/page-header.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { sanitizeAmount } from '@/modules/wallet-details/helper/shared-wallet.helper';
import OverviewItem from '../../overview-item.component';
import styles from './manage-fund.module.scss';

export type IManageFundType = {
  activeWallet: Wallet;
  onCloseClick: any;
  getAllWallets: any;
};
const ManageFund = (props: IManageFundType) => {
  const { showDialog } = useDialog();
  const { onCloseClick, activeWallet, getAllWallets } = props;
  const walletService = new WalletService();
  const { isPublisher } = useUser();
  const [downloadUrl, setDownloadUrl] = useState('');
  const {
    paymentGateway: { creditCardEnabled, paymentGatewayType },
  } = useConfigs();

  const { walletList, hasNextPage, isLoading, handleSearch, handleScroll } = useManageFundWallet(
    { sort: '+name', filters: { kinds: activeWallet.kind ? [activeWallet.kind] : undefined } },
    activeWallet.paymentMethod || undefined,
    isPublisher,
  );

  const { showAlert } = useAlert();

  const walletPaymentMethods = useMemo(() => {
    let availableMethods = [...WALLET_PAYMENT_OPTIONS];
    if (creditCardEnabled) {
      availableMethods.push(WALLET_PAYMENT_CREDIT_CARD_OPTION);
    }
    if (activeWallet.paymentMethod) {
      availableMethods = availableMethods.filter(option => option.value === activeWallet.paymentMethod);
    }
    if (isPublisher) {
      return availableMethods;
    } else {
      return availableMethods.filter(option => option.value !== WalletPaymentMethod.Contract);
    }
  }, [isPublisher, creditCardEnabled]);

  const manageFundForm = useFormik<Omit<WalletBalanceInput, 'walletId'> & { walletId: string; activeWallet?: Wallet }>({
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
        const input: WalletBalanceInput = {
          ...values,
          paymentMethod:
            values.actionType === ManageFundTypes.TRANSFER ? WalletPaymentMethod.None : values.paymentMethod,
          actionType:
            values.paymentMethod === WalletPaymentMethod.Contract
              ? WalletActionType.FundsAddedWithLegalContract
              : values.actionType,
          amount: sanitizeAmount(values.amount),
          walletId: values.walletId || undefined,
        };
        if ((input as any).activeWallet) {
          delete (input as any).activeWallet;
        }
        await walletService.updateWalletBalance({
          id: activeWallet.id,
          walletBalanceInput: input,
        });
        showAlert('Successfully updated', AlertVariant.SUCCESS);
        getAllWallets();
        onCloseClick();
      } catch (_error: any) {
        // showAlert(error || error?.message || 'There is something error while updating..', AlertVariant.ERROR);
      }
    },
  });

  const { touched, errors, values, handleChange, setFieldValue, setValues } = manageFundForm;

  const handleFileRemove = async () => {
    try {
      const res = await walletService.deleteUploadedContract({ fileId: values.fileUrl as string });
      if (res?.deleteUploadedContract) {
        setFieldValue('fileUrl', '');
        setDownloadUrl('');
      }
    } catch (error) {
      showAlert((error as any)?.message, AlertVariant.ERROR);
    }
  };

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (files && files.length > 0) {
      try {
        const MAX_FILE_SIZE = 30000; // 30MB
        const selectedFile = files[0];
        const fileSizeKiloBytes = selectedFile.size / 1024;
        if (fileSizeKiloBytes > MAX_FILE_SIZE) {
          showAlert('File size should be less than 30 MB', AlertVariant.ERROR);
          return;
        }
        const response = await walletService.uploadLegalContract(selectedFile);
        if (response) {
          setFieldValue('fileUrl', response?.signedUrl);
          setDownloadUrl(response?.downloadUrl);
        }
      } catch (error) {
        showAlert((error as any)?.message, AlertVariant.ERROR);
      }
    }
  };

  const walletActionTypes = useMemo(
    () => (isPublisher ? WalletMangeActions : WalletMangeActionsAdvertisers),
    [isPublisher],
  );

  const walletCalculator = (amount: number, type: string) => {
    const result =
      type === ManageFundTypes.TRANSFER ? activeWallet.currentBalance - amount : activeWallet.currentBalance + amount;
    return result < 0 ? 0 : result;
  };

  const confirmProceed = () => {
    showDialog({
      testId: 'confirm-funds-dailog',
      title: 'Adding funds to your wallet?',
      titleProps: {
        icon: <InfoIcon color={colors.red400} />,
      },
      message: `Please confirm to proceed with the transaction.`,
      confirmBtnProps: {
        text: 'Yes, Proceed',
        color: 'primary',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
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
      },
      rejectHandler: () => {},
    });
  };

  const columns = getFundColumns();

  return (
    <div className={styles.container} data-testid="manage-fund-drawer">
      <PageHeader title="Manage Fund" ActionComponent={() => <CloseIcon onClick={() => onCloseClick()} />} />
      <form onSubmit={manageFundForm.handleSubmit}>
        <div className={styles.contentWrapper}>
          <div className={styles.balance}>
            <OverviewItem
              label="Available Balance"
              toolTip="The amount of fund that can be allocated to different ad items."
              className={styles.manage_fund_items}
            >
              <Typography variant="body-large-semibold" fontSize="md" fontWeight="Bold">
                {formatCurrency(activeWallet.currentBalance)}
              </Typography>
            </OverviewItem>

            <OverviewItem
              label="Total Ad Spend/ Total Fund"
              toolTip={`Total Ad Spend is the amount already spent by ad items that are associated with this wallet to date.

Total Fund refers to the amount of fund within this wallet.`}
              className={styles.manage_fund_items}
            >
              <Typography variant="body-large-semibold" fontSize="md" fontWeight="Bold">
                {manageFundForm.values.amount
                  ? numericHelper(
                      walletCalculator(Number(manageFundForm.values.amount), manageFundForm.values.actionType),
                      {
                        append: '$',
                        trimTo: 5,
                      },
                    )
                  : '-'}
              </Typography>
            </OverviewItem>
          </div>
          <div className={styles.actions}>
            <div className={styles.first_section}>
              <Field label="Actions">
                <RadioGroup
                  // id="actionType"
                  radioFirst
                  value={manageFundForm.values.actionType}
                  onValueChange={newValue => {
                    if (values.fileUrl) {
                      handleFileRemove();
                    }
                    setValues(prev => ({
                      ...prev,
                      actionType: newValue,
                      fileUrl: '',
                      ioContractNumber: '',
                      paymentMethod: newValue !== ManageFundTypes.ADD ? WalletPaymentMethod.None : '',
                    }));
                  }}
                  options={walletActionTypes}
                />
              </Field>
              {values.actionType && (
                <CarterInput
                  type="text"
                  data-testid="fund-amount"
                  name="amount"
                  labelProps={{
                    label: ManageFundTitle[values.actionType] ?? ManageFundTitle.ADD,
                  }}
                  placeholder="Enter the amount"
                  required
                  width="100%"
                  errorMessage={errors.amount as string}
                  value={values.amount}
                  onChange={event => {
                    const val = event.target.value;
                    if (/^\d*\.?\d*$/.test(val)) {
                      setFieldValue('amount', val);
                    }
                  }}
                />
              )}

              {values.actionType === ManageFundTypes.TRANSFER && (
                <Field label="Select Target Wallet" required errorMessage={errors.walletId as string}>
                  <TabularAutocomplete
                    inputProps={{
                      placeholder: 'Search for Target Wallet',
                    }}
                    enableRowSelection={row => {
                      // disable current wallet from the list
                      return row.original.id !== values?.activeWallet?.id;
                    }}
                    handleSearch={handleSearch}
                    options={walletList || []}
                    showHeader={false}
                    hasNextPage={hasNextPage}
                    loading={isLoading}
                    data-testid="fund-wallet-id"
                    selectedOptions={
                      values.walletId && walletList ? walletList.filter(wallet => wallet.id === values.walletId) : []
                    }
                    columns={columns}
                    onScroll={handleScroll}
                    onSelectionChange={(selected: Wallet[]) => setFieldValue('walletId', selected[0]?.id || '')}
                    mode="single"
                  />
                </Field>
              )}
            </div>
            {values.actionType === ManageFundTypes.ADD && (
              <div className={styles.payment_section}>
                {walletPaymentMethods.length !== 0 ? (
                  <Field
                    label="Payment Method"
                    errorMessage={touched.paymentMethod && !!errors.paymentMethod ? errors.paymentMethod : ''}
                  >
                    <RadioGroup
                      value={values.paymentMethod}
                      radioFirst
                      onValueChange={value => setFieldValue('paymentMethod', value)}
                      options={walletPaymentMethods}
                    />
                  </Field>
                ) : (
                  <WarningBar label="No Payment Method Available" />
                )}
                {values.paymentMethod === WalletPaymentMethod.Contract && (
                  <Field
                    label="Upload Contract (.pdf or .docx)"
                    errorMessage={
                      !!errors.fileUrl || (touched.ioContractNumber && !!errors.ioContractNumber)
                        ? errors.fileUrl || errors.ioContractNumber
                        : ''
                    }
                  >
                    <div className={styles.contract_container}>
                      <FileUploadButton
                        handleFileRemove={handleFileRemove}
                        fileUrl={values.fileUrl as string}
                        downloadUrl={downloadUrl}
                        hideDownloadIcon
                        inputProps={{
                          accept: '.pdf, .docx',
                          onChange: e => {
                            handleFileSelect(e);
                          },
                        }}
                      />
                      <CarterInput
                        type="text"
                        data-testid="ioContractNumber"
                        name="ioContractNumber"
                        onChange={handleChange}
                        placeholder="Input Contract Number"
                      />
                    </div>
                  </Field>
                )}
              </div>
            )}
          </div>
        </div>
        <div className={styles.headActionForm}>
          {values.actionType === ManageFundTypes.ADD && values.paymentMethod === WalletPaymentMethod.CreditCard ? (
            <CarterButton
              data-testid="submit-button"
              variant="primary"
              disabled={!manageFundForm.isValid || !manageFundForm.dirty}
              onClick={() => confirmProceed()}
              type="button"
              label="Next"
            />
          ) : (
            <CarterButton
              data-testid="submit-button"
              label="Save Changes"
              variant="primary"
              disabled={!manageFundForm.isValid || !manageFundForm.dirty}
              type="submit"
            />
          )}
          <CarterButton label="Cancel" variant="text-only" type="button" onClick={() => onCloseClick()} />
        </div>
      </form>
    </div>
  );
};

export default ManageFund;
