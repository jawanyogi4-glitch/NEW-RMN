import { CarterCheckbox, carterColors, CarterInput, CarterSelect, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { Currency, StatusType } from 'types';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { Banknote } from '@/lib/icons';
import Field from '@/components/field/field.component';
import { getBaseNumberInputProps } from '@/layouts/social-form-layout/helper';
import useAccount from '@/contexts/account/account-data.hook';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import DateTimeParser from '@/lib/date-time-parser';
import { useCampaignDetails } from '@/modules/social-campaign-forms/contexts/campaign-details.provider';
import useUnifiedCampaignWalletList from '@/modules/social-campaign-forms/campaign/helper/unified-campaign-wallet-list.helper';
import { numericHelper, truncateString } from '@/common/helpers';
import SingularAutoComplete from '@/components/singular-auto-complete/singular-auto-complete.component';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { getWalletBudgetImpact } from '@/common/schemas/unified-campaign-schema.yup';
import { UnifiedCampaignFormInput } from '../../../../helper/campaign-form.type';
import { useSocialCampaignFormStatus } from '../../../../context/campaign-status.provider';
import styles from './unified-campaign-cap-form.module.scss';

const FIFTEEN_SECONDS = 1000 * 15;

const UnifiedCampaignCapForm = () => {
  const { query } = useRouter();
  const isEditCampaign = !!query?.campaignId;
  const { account, timeZone } = useAccount();
  const { isEditMode, isViewMode } = useSocialCampaignFormStatus();
  const { enableOffsiteWallet } = useFeatureFlag();
  const { values, touched, errors, handleChange, setFieldValue, setValues, setFieldTouched } =
    useFormikContext<UnifiedCampaignFormInput>();
  const { campaign } = useCampaignDetails();

  const {
    list: walletList,
    handleSearch: handleWalletSearch,
    handleScroll: handleWalletScroll,
    isLoading: isLoadingWallet,
  } = useUnifiedCampaignWalletList({
    invokeQuery: enableOffsiteWallet && !!values.brandId,
    brandId: values.brandId,
  });

  const [isImmediatelyChecked, setIsImmediatelyChecked] = useState<boolean>(false);
  const startDateTimer = useRef<NodeJS.Timeout>();

  const isCurrentTimePassed = values.startDate
    ? DateTimeParser.utc(values.startDate).isBefore(DateTimeParser.utc())
    : false;
  const isEndTimePassed = values.endDate ? DateTimeParser.utc(values.endDate).isBefore(DateTimeParser.utc()) : false;

  const showImmediatelyOption = () => {
    if (campaign?.status === StatusType.Draft) return true;
    if (!campaign?.startDate) return true;
    if (isImmediatelyChecked) return true;
    if (!isCurrentTimePassed) return true;
    return false;
  };

  const handleImmediatelyCheckChange = (checked: boolean) => {
    if (checked) {
      const currentTime = DateTimeParser.tz(timeZone).utc().add(1, 'minute');
      const defaultEndDate = currentTime.clone().add(1, 'hour');
      setFieldValue?.('startDate', currentTime);
      setFieldValue?.('endDate', defaultEndDate);
      setFieldTouched?.('startDate', false, false);
      setFieldTouched?.('endDate', false, false);
      startDateTimer.current = setInterval(() => {
        const nextStart = DateTimeParser.tz(timeZone).utc().add(1, 'minute');
        setFieldValue?.('startDate', nextStart);
      }, FIFTEEN_SECONDS);
    } else {
      clearInterval(startDateTimer.current);
      const defaultStartDate = DateTimeParser.tz(timeZone)
        .utc()
        .add(1, 'hour')
        .set('minute', 0)
        .set('seconds', 0)
        .set('milliseconds', 0);
      setFieldValue?.('startDate', defaultStartDate);
    }
    setIsImmediatelyChecked(checked);
  };

  const getDatePickerDisabledState = () => {
    if (isImmediatelyChecked) return 'start';
    if (campaign?.status === StatusType?.Draft) return false;
    if (isCurrentTimePassed && isEndTimePassed) return true;
    else if (campaign?.startDate === undefined) return false;
    else if (isImmediatelyChecked || (isCurrentTimePassed && isImmediatelyChecked) || isCurrentTimePassed)
      return 'start';
    else return false;
  };

  const minEndDateTime = useMemo(() => {
    const now = DateTimeParser.tz(timeZone);
    const parsedStartDate =
      typeof values.startDate === 'string'
        ? DateTimeParser.tz(values.startDate, timeZone)
        : values.startDate?.clone?.() || now;
    if (isEditMode) {
      return parsedStartDate.isBefore(now) ? now.clone().add(1, 'hour') : parsedStartDate.clone().add(1, 'hour');
    }
    return parsedStartDate.clone().add(1, 'hour');
  }, [isEditMode, values.startDate, timeZone]);

  const walletAmountDifference = useMemo(
    () =>
      getWalletBudgetImpact({
        totalBudget: values.totalBudget,
        campaignTotalBudget: values.campaignTotalBudget,
        walletId: values.wallet?.id,
        campaignWalletId: values.campaignWalletId,
      }),
    [values.totalBudget, values.campaignTotalBudget, values.wallet?.id, values.campaignWalletId],
  );

  const isSameWallet = useMemo(
    () =>
      !!values.wallet?.id && !!values.campaignWalletId && Number(values.wallet.id) === Number(values.campaignWalletId),
    [values.wallet?.id, values.campaignWalletId],
  );

  const totalBudgetFooterNote = useMemo(() => {
    const baseNote = 'Maximum spend across all channels combined.';
    if (!enableOffsiteWallet || !values.wallet?.id || !isSameWallet || walletAmountDifference === 0 || errors.wallet) {
      return baseNote;
    }
    const formattedAmount = numericHelper(Math.abs(walletAmountDifference), {
      append: '$',
      appendPosition: 'start',
      defaultValue: '0',
      trimTo: 5,
      includeZero: true,
    });
    if (walletAmountDifference < 0) {
      return `${baseNote} ${formattedAmount} will be refunded to wallet.`;
    }
    return `${baseNote} ${formattedAmount} will be deducted from wallet.`;
  }, [enableOffsiteWallet, values.wallet?.id, isSameWallet, walletAmountDifference, errors.wallet]);

  return (
    <FormCardLayout
      headerProps={{
        icon: <Banknote color={carterColors['green-500']} />,
        iconVariant: 'success',
        title: 'Flight Dates & Budget',
        subTitle: 'Set the campaign schedule and total spend cap across all channels',
      }}
    >
      <div className={styles.container}>
        <div className={styles.row_wrapper}>
          <Field
            label="Start and End Date"
            fullWidth
            required
            moreInfo={`The dates you select will be in ${timeZone} timezone. Make sure this timezone aligns with your intended schedule`}
            errorMessage={
              isImmediatelyChecked ? undefined : (errors.startDate as string) || (errors.endDate as string)
            }
            footerNote="Applies to all channels unless overridden per ad item"
            RightComponent={() =>
              showImmediatelyOption() ? (
                <div className={styles.immediate_wrapper}>
                  <CarterCheckbox
                    checked={!!isImmediatelyChecked}
                    onChange={({ target }) => {
                      handleImmediatelyCheckChange(target.checked);
                    }}
                    label="Start Immediately"
                  />
                </div>
              ) : null
            }
          >
            <DateRangePicker
              value={{ startDate: values.startDate, endDate: values.endDate }}
              disabled={getDatePickerDisabledState()}
              withTimezone
              unified={!isEditCampaign || !values.startDate || !values.endDate}
              calendarProps={{
                startDatePicker: {
                  minDateTime: isImmediatelyChecked
                    ? DateTimeParser.tz(timeZone)
                    : DateTimeParser.tz(timeZone).add(1, 'hour'),
                  maxDateTime: isImmediatelyChecked ? DateTimeParser.tz(timeZone).add(5, 'minutes') : undefined,
                },
                endDatePicker: {
                  minDateTime: minEndDateTime,
                },
              }}
              onChange={({ startDate, endDate }: any) => {
                setValues(prev => {
                  const nextValues = { ...prev, startDate, endDate };

                  if (isImmediatelyChecked && startDate && startDate !== prev.startDate) {
                    const now = DateTimeParser.tz(timeZone);
                    const selectedStartDate = DateTimeParser.tz(startDate, timeZone);

                    if (selectedStartDate.isAfter(now.clone().add(5, 'minutes'))) {
                      nextValues.startDate = prev.startDate;
                    }
                  }

                  return nextValues;
                });
              }}
              showClearButton
              unifiedImmediatelyChecked={isImmediatelyChecked}
            />
          </Field>

          <Field label="Currency" fullWidth required>
            <CarterSelect
              options={[{ label: 'USD - US Dollar', value: Currency.Usd }]}
              name="currency"
              disabled
              value={values.currency}
              onChange={handleChange}
            />
          </Field>
        </div>
        <div className={styles.budget_grid}>
          {enableOffsiteWallet && (
            <Field
              label="Wallet"
              errorMessage={touched.wallet && errors.wallet}
              fullWidth
              required
              footerNote={
                values.wallet?.id
                  ? `Current Balance: ${numericHelper(values.wallet?.currentBalance, {
                      append: '$',
                      appendPosition: 'start',
                      defaultValue: '0',
                      trimTo: 5,
                      includeZero: true,
                    })} USD`
                  : 'Select a wallet to view current balance'
              }
            >
              <SingularAutoComplete
                options={walletList}
                value={values.wallet}
                disabled={isViewMode || !values.brandId || (!!campaign?.status && campaign.status !== StatusType.Draft)}
                handleScroll={handleWalletScroll}
                handleSearch={handleWalletSearch}
                maxLength="256"
                renderInputProps={{
                  placeholder: 'Select Wallet',
                }}
                autoCompleteProps={{
                  loading: isLoadingWallet,
                  size: 'small',
                  getOptionLabel: option => option.name,
                  renderOption: ({ key, ...renderProps }: any, option) => (
                    <li key={key} {...renderProps}>
                      <Typography>
                        {`${truncateString(option.name, 50)} | ${numericHelper(option?.currentBalance, {
                          append: `$`,
                          appendPosition: 'start',
                          defaultValue: '0',
                          trimTo: 5,
                          includeZero: true,
                          shorten: true,
                        })} USD`}
                      </Typography>
                    </li>
                  ),
                  loadingText: '',
                  isOptionEqualToValue: (option, value) => Number(option.id) === Number(value.id),
                  onChange: async (_, value) => {
                    await setFieldValue('wallet', value);
                    setFieldTouched('wallet', true, false);
                  },
                }}
                testId="aditem-wallet-dropdown"
              />
            </Field>
          )}
          <Field
            label="Total Budget (Cap Limit)"
            errorMessage={touched.totalBudget && errors.totalBudget}
            fullWidth
            required
            footerNote={totalBudgetFooterNote}
            moreInfo={"The maximum spend for this campaign across all ad items. We won't exceed this cap."}
          >
            <CarterInput
              name="totalBudget"
              value={values.totalBudget}
              onChange={e => {
                setFieldTouched('totalBudget', true, false);
                handleChange(e);
              }}
              onFocus={() => setFieldTouched('totalBudget', true, true)}
              disabled={isViewMode}
              data-testid="budget-Amount"
              {...getBaseNumberInputProps(account)}
              onKeyDown={evt => (evt.key === 'e' || evt.key === 'E') && evt.preventDefault()}
              onPaste={evt => {
                const paste = evt.clipboardData?.getData('text');
                if (paste && (/[eE-]/.test(paste) || Number.parseFloat(paste) <= 0)) {
                  evt.preventDefault();
                }
              }}
              min="0.01"
              step=".01"
            />
          </Field>
          <Field label="Timezone" required fullWidth footerNote="Used for flight dates, pacing, and reporting">
            <CarterInput name="timezone" value={values.timezone} onChange={handleChange} disabled />
          </Field>
        </div>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedCampaignCapForm;
