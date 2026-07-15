import { useMemo } from 'react';
import { carterColors, CarterCheckbox, CarterInput, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { WalletKind, WalletPaymentMethod } from 'types';
import Field from '@/components/field/field.component';
import FileUploadButton from '@/components/button/file-upload.component';
import { WALLET_PAYMENT_CREDIT_CARD_OPTION, WALLET_PAYMENT_OPTIONS } from '@/common/picker-options';
import useUser from '@/contexts/user-data/user-data.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { WalletEnums } from '@/modules/wallet/common/wallet.common';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import { useFileHandlerForWallet, WALLET_FUNDING_METHOD_META, WalletFormInput } from '../../helper/wallet-form.helper';
import styles from './wallet-add-funds.module.scss';

const WalletAddFunds = () => {
  const { isAdvertiser } = useUser();
  const { paymentGateway } = useConfigs();
  const { creditCardEnabled } = paymentGateway;
  const { setFieldValue, handleChange, setValues, touched, errors, values } = useFormikContext<WalletFormInput>();

  const walletPaymentMethods = useMemo(() => {
    if (isAdvertiser) {
      return creditCardEnabled ? [WALLET_PAYMENT_CREDIT_CARD_OPTION] : [];
    }
    return creditCardEnabled
      ? WALLET_PAYMENT_OPTIONS.concat(WALLET_PAYMENT_CREDIT_CARD_OPTION)
      : WALLET_PAYMENT_OPTIONS;
  }, [isAdvertiser, creditCardEnabled]);

  const fundingMethodOptions = useMemo(
    () =>
      walletPaymentMethods.map(option => {
        const meta = WALLET_FUNDING_METHOD_META[option.value];

        return {
          value: option.value,
          label: meta.label,
          mainClass:
            values.paymentMethod === option.value ? styles.funding_method_active : styles.funding_method_inactive,
        };
      }),
    [walletPaymentMethods, values.paymentMethod],
  );

  const { handleFileSelect: handleIOContractSelect, handleFileRemove: handleIOContractRemove } =
    useFileHandlerForWallet();

  const handleContractErrors = () => {
    let fileError = undefined;
    let ioNumberError = undefined;
    if (errors.fileUrl) {
      return errors.fileUrl;
    }
    if (touched.ioContractNumber ?? !!errors.ioContractNumber) {
      ioNumberError = errors.ioContractNumber;
    }

    return `${fileError ?? ''} ${ioNumberError ?? ''}`;
  };

  const handleFileSelect = async (files: FileList) => {
    const response = await handleIOContractSelect(files);
    if (response?.downloadUrl && response.fileUrl) {
      setValues(prev => ({
        ...prev,
        fileUrl: response.fileUrl,
        downloadUrl: response.downloadUrl,
      }));
    }
  };

  const handleFileRemove = async () => {
    const isDeleted = await handleIOContractRemove(values.fileUrl as string);
    if (isDeleted) {
      setValues(prev => ({
        ...prev,
        fileUrl: '',
        downloadUrl: '',
      }));
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.divider} />
      {values.kind === WalletKind.Onsite && (
        <CarterCheckbox
          id="addFunds"
          label="Add Fund to this wallet"
          checked={!!values.isAddFundToWallet}
          data-testid="addFundCheckbox"
          onChange={() => {
            setValues(prev => ({
              ...prev,
              isAddFundToWallet: !prev.isAddFundToWallet,
              paymentMethod: isAdvertiser ? WalletPaymentMethod.CreditCard : '',
              amount: '',
            }));
          }}
        />
      )}

      {values.isAddFundToWallet && (
        <>
          {walletPaymentMethods.length > 0 ? (
            <>
              <div className={styles.funding_method_section}>
                <div className={styles.funding_method_header}>
                  <Typography variant="body-semibold" color={carterColors['text-800']}>
                    Funding method *
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    Select how this wallet will be loaded
                  </Typography>
                </div>
                <CarterRadioGroup
                  radioFirst
                  className={styles.funding_method_radio_group}
                  value={values.paymentMethod}
                  onValueChange={value =>
                    setValues(prev => ({
                      ...prev,
                      paymentMethod: value,
                    }))
                  }
                  options={fundingMethodOptions}
                  renderOption={item => (
                    <div className={styles.funding_method_label}>
                      <Typography variant="body-medium" fontFamily="Roboto" color={carterColors['text-800']}>
                        {item.label}
                      </Typography>
                      <Typography variant="caption-regular" color={carterColors['text-800']}>
                        {WALLET_FUNDING_METHOD_META[item.value as string]?.description}
                      </Typography>
                    </div>
                  )}
                />
                {errors.paymentMethod && (
                  <Typography color={carterColors['red-700']}>{errors.paymentMethod}</Typography>
                )}
              </div>

              <div className={styles.wallet_fund_input_section}>
                <Field label="Wallet Total Fund" moreInfo={WalletEnums.WALLET_AMOUNT_TOOLTIP} fullWidth required>
                  <CarterInput
                    required
                    data-testid="walletFund"
                    name="amount"
                    type="text"
                    value={values.amount}
                    onChange={event => {
                      if (/^\d*\.?\d*$/.test(event.target.value)) {
                        setFieldValue('amount', event.target.value);
                      }
                    }}
                    iconProps={{
                      start: [
                        {
                          icon: <Typography>$</Typography>,
                        },
                      ],
                      end: [
                        {
                          icon: <Typography>USD</Typography>,
                        },
                      ],
                    }}
                    placeholder="0.00"
                    errorMessage={errors.amount}
                    adjustablePadding={{
                      start: '32px',
                      end: '45px',
                    }}
                  />
                </Field>
                {values.paymentMethod === WalletPaymentMethod.Contract ? (
                  <Field
                    label="Upload Contract (.pdf or .docx) with Number"
                    required
                    fullWidth
                    errorMessage={handleContractErrors()}
                  >
                    {values.fileUrl ? (
                      <div className={styles.contract_container}>
                        <FileUploadButton
                          fileUrl={values.fileUrl as string}
                          downloadUrl={values.downloadUrl}
                          hideDownloadIcon
                          handleFileRemove={handleFileRemove}
                        />
                        <CarterInput
                          type="text"
                          data-testid="ioContractNumber"
                          name="ioContractNumber"
                          maxLength={30}
                          placeholder="Enter Contract Number"
                          value={values.ioContractNumber as string}
                          onChange={handleChange}
                        />
                      </div>
                    ) : (
                      <FilePickerDropzone
                        acceptTypes=".pdf, .docx"
                        uploadOnSelect={false}
                        multiple={false}
                        handleFileSelect={handleFileSelect}
                        secondaryTitle="Supports .pdf or .docx extension"
                      />
                    )}
                  </Field>
                ) : (
                  <div className={styles.empty_div} />
                )}
              </div>
            </>
          ) : (
            <WarningBar label="No Payment Method Available" />
          )}
        </>
      )}
    </div>
  );
};

export default WalletAddFunds;
