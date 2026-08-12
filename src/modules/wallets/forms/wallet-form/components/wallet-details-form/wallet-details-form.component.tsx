import { useMemo } from 'react';
import {
  Callout,
  Checkbox,
  DatePicker,
  FileUploadDropzone,
  RadioGroup,
  SectionCard,
  TextField,
  Typography,
} from 'carter-dsl';
import { useFormikContext } from 'formik';
import { Wallet, WalletKind, WalletPaymentMethod } from 'types';
import { WALLET_PAYMENT_CREDIT_CARD_OPTION, WALLET_PAYMENT_OPTIONS } from '@/common/picker-options';
import { openUrlInNewTab, parseFileName } from '@/common/helpers';
import useUser from '@/contexts/user-data/user-data.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { WalletIcon } from '@/lib/icons';
import { WalletEnums } from '@/modules/wallets/common/wallet.common';
import {
  useFileHandlerForWallet,
  WALLET_FUNDING_METHOD_META,
  WalletFormInput,
} from '../../helper/wallet-form.helper';
import { useWalletFormDatesHelper } from '../../helper/wallet-form-dates.helper';
import WalletChannelAllocation from './wallet-channel-allocation/wallet-channel-allocation.component';
import styles from './wallet-details-form.module.scss';

const toPickerDate = (value?: string | DateTimeType | null): Date | null => {
  if (!value) {
    return null;
  }
  if (DateTimeParser.isMoment(value)) {
    return (value as DateTimeType).toDate();
  }
  return new Date(value as string);
};

const toFormDate = (date: Date | null, timeZone: string): DateTimeType | undefined =>
  date ? DateTimeParser.tz(date, timeZone) : undefined;

type WalletDetailsProps = {
  isEditForm: boolean;
  wallet?: Wallet;
};

const WalletDetails = ({ isEditForm, wallet }: WalletDetailsProps) => {
  const { isAdvertiser } = useUser();
  const { paymentGateway } = useConfigs();
  const { creditCardEnabled } = paymentGateway;
  const { timeZone } = useAccount();
  const { values, errors, touched, setFieldValue, setValues, handleChange, submitCount } =
    useFormikContext<WalletFormInput>();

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
      walletPaymentMethods.map(option => ({
        value: option.value,
        label: WALLET_FUNDING_METHOD_META[option.value]?.label ?? option.label,
        description: WALLET_FUNDING_METHOD_META[option.value]?.description,
      })),
    [walletPaymentMethods],
  );

  const { handleFileSelect: handleIOContractSelect, handleFileRemove: handleIOContractRemove } =
    useFileHandlerForWallet();

  const {
    minimumStartDate,
    minimumEndDate,
    isDateScheduleAllowed,
    isDateScheduleBlocked,
    defaultStartDate,
    defaultEndDate,
  } = useWalletFormDatesHelper({ wallet, values });

  const isContract = values.paymentMethod === WalletPaymentMethod.Contract;
  const isCreditCard = values.paymentMethod === WalletPaymentMethod.CreditCard;
  const isOnsite = values.kind === WalletKind.Onsite;
  const isOffsite = values.kind === WalletKind.Offsite;
  const showFundingFields = !isEditForm && !!values.isAddFundToWallet;

  const handleFileSelect = async (selectedFiles: File[]) => {
    if (!selectedFiles.length) {
      return;
    }
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(selectedFiles[0]);
    const response = await handleIOContractSelect(dataTransfer.files);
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

  const uploadedContractFiles = useMemo(() => {
    if (!values.fileUrl) {
      return [];
    }
    const fileName = parseFileName(values.fileUrl as string) || 'contract';
    return [{ id: fileName, name: fileName, url: values.fileUrl as string }];
  }, [values.fileUrl]);

  const handleAmountChange = (value: string) => {
    if (/^\d*\.?\d*$/.test(value)) {
      setFieldValue('amount', value);
    }
  };

  const currencyAdornment = <span className={styles.currency_adornment}>{values.currency || 'USD'}</span>;
  const dollarAdornment = <span className={styles.currency_adornment}>$</span>;

  return (
    <SectionCard icon={<WalletIcon size={24} />} label="Wallet Details">
      <div className={styles.section_fields}>
        <TextField
          id="name"
          name="name"
          data-testid="walletName"
          label={{ label: 'Wallet Name', required: true }}
          placeholder="Enter name for this wallet"
          value={values.name}
          onChange={handleChange}
          validationState={touched.name && errors.name ? 'error' : 'none'}
          helperText={touched.name && errors.name ? errors.name : undefined}
        />

        {!isEditForm && (
          <Checkbox
            id="addFunds"
            label="Add fund to this wallet"
            checked={!!values.isAddFundToWallet}
            size="medium"
            data-testid="addFundCheckbox"
            onCheckedChange={checked => {
              setValues(prev => ({
                ...prev,
                isAddFundToWallet: checked,
                paymentMethod: isAdvertiser ? WalletPaymentMethod.CreditCard : '',
                amount: '',
                ...(!checked && { channelConfig: [] }),
              }));
            }}
          />
        )}

        {showFundingFields && (
          <>
            {walletPaymentMethods.length > 0 ? (
              <>
                <RadioGroup
                  name="paymentMethod"
                  label={{ label: 'Funding method', required: true }}
                  orientation="horizontal"
                  variant="container"
                  fullWidth
                  className={styles.radio_group}
                  value={values.paymentMethod as string}
                  options={fundingMethodOptions}
                  onValueChange={value =>
                    setValues(prev => ({
                      ...prev,
                      paymentMethod: value,
                      paymentServiceToken: '',
                    }))
                  }
                  validationState={errors.paymentMethod ? 'error' : 'none'}
                  helperText={errors.paymentMethod || 'Select how this wallet will be loaded'}
                />

                {isCreditCard && (
                  <TextField
                    id="amount"
                    name="amount"
                    data-testid="walletFund"
                    label={{ label: 'Total funded', required: true }}
                    placeholder="0"
                    value={values.amount || ''}
                    onChange={e => handleAmountChange(e.target.value)}
                    leadingIcon={dollarAdornment}
                    trailingIcon={currencyAdornment}
                    validationState={errors.amount ? 'error' : 'none'}
                    helperText={errors.amount}
                  />
                )}

                {isContract && (
                  <div className={styles.funding_row_single}>
                    <div className={styles.funding_row}>
                      <TextField
                        id="ioContractNumber"
                        name="ioContractNumber"
                        data-testid="ioContractNumber"
                        label={{ label: 'Contract Number', required: true }}
                        placeholder="IO contract number (e.g IO-2026-0099)"
                        value={values.ioContractNumber as string}
                        onChange={handleChange}
                        validationState={touched.ioContractNumber && errors.ioContractNumber ? 'error' : 'none'}
                        helperText={
                          touched.ioContractNumber && errors.ioContractNumber ? errors.ioContractNumber : undefined
                        }
                      />
                      <TextField
                        id="amount"
                        name="amount"
                        label={{ label: 'Total Funded', required: true }}
                        placeholder="0"
                        value={values.amount || ''}
                        onChange={e => handleAmountChange(e.target.value)}
                        leadingIcon={dollarAdornment}
                        trailingIcon={currencyAdornment}
                        validationState={errors.amount ? 'error' : 'none'}
                        helperText={errors.amount}
                      />
                    </div>

                    <FileUploadDropzone
                      accept=".pdf,.docx"
                      multiple={false}
                      files={uploadedContractFiles}
                      label={{
                        label: 'Upload contract',
                        description: 'Supports .PDF or .word formats',
                      }}
                      onFileSelect={handleFileSelect}
                      onRemoveFile={handleFileRemove}
                      onPreview={
                        values.downloadUrl ? () => openUrlInNewTab(values.downloadUrl as string) : undefined
                      }
                      errorMessage={submitCount > 0 ? errors.fileUrl : undefined}
                    />
                  </div>
                )}
              </>
            ) : (
              <Callout title="No Payment Method Available" variant="warning" />
            )}
          </>
        )}

        {isOnsite && isEditForm && (
          <div className={styles.subsection}>
            {isDateScheduleBlocked ? (
              <Callout title={WalletEnums.WALLET_SCHEDULE_BLOCKED} variant="warning" />
            ) : isDateScheduleAllowed ? (
              <>
                <Checkbox
                  id="isScheduled"
                  label="Set Schedule for This Wallet"
                  checked={!!values.isScheduled}
                  data-testid="addScheduleCheckBox"
                  onCheckedChange={checked => {
                    setValues(prev => ({
                      ...prev,
                      isScheduled: checked,
                      startDate: checked ? defaultStartDate : undefined,
                      endDate: checked ? defaultEndDate : undefined,
                    }));
                  }}
                />

                {values.isScheduled && (
                  <div>
                    <Typography
                      variant="label-large"
                      title={`The dates you select will be in ${timeZone} timezone. Make sure this timezone aligns with your intended schedule`}
                    >
                      Start and End Date
                    </Typography>
                    <div className={styles.date_range}>
                      <DatePicker
                        value={toPickerDate(values.startDate)}
                        timezone={timeZone}
                        valueOutput="timezone"
                        minimumDate={minimumStartDate?.toDate()}
                        hourProps={{ showHours: true }}
                        placeholder="Start date"
                        onDateChange={date => {
                          setValues(prev => ({
                            ...prev,
                            startDate: toFormDate(date, timeZone),
                          }));
                        }}
                      />
                      <DatePicker
                        value={toPickerDate(values.endDate)}
                        timezone={timeZone}
                        valueOutput="timezone"
                        minimumDate={minimumEndDate?.toDate()}
                        hourProps={{ showHours: true, includeEndOfDay: true }}
                        placeholder="End date"
                        onDateChange={date => {
                          setValues(prev => ({
                            ...prev,
                            endDate: toFormDate(date, timeZone),
                          }));
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        )}

        {isOffsite && (isEditForm || !!values.isAddFundToWallet) && <WalletChannelAllocation />}
      </div>
    </SectionCard>
  );
};

export default WalletDetails;
