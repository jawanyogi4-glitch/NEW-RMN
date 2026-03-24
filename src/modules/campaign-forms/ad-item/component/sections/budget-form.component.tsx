import { Button, carterColors, CarterInput, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { BidType, BudgetType, GoalType, PacingWeight } from 'types';
import { useMemo } from 'react';
import { Landmark } from '@/lib/icons';
import { BID_TYPE_OPTIONS, BOOLEAN_OPTIONS, BUDGET_OPTIONS, GOAL_OPTIONS } from '@/common/picker-options';
import useAccount from '@/contexts/account/account-data.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import Field from '@/components/field/field.component';
import { BOOLEAN_ENUM, CURRENCY, DATE_FORMAT, REQUIRED_BUDGET_LABELS } from '@/common/constants';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import SingularAutoComplete from '@/components/singular-auto-complete/singular-auto-complete.component';
import { numericHelper, truncateString } from '@/common/helpers';
import { showAlert } from '@/redux/actions';
import DateTimeParser from '@/lib/date-time-parser';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import styles from '../../styles/sections/budget-form.module.scss';
import { useApplicableWalletFormCampaign, PreventNegative } from '../../helper/ad-item-form-list.helper';
import { useAdItemFormStatus } from '../../context/ad-item-status.provider';
import { AdItemFormInput, AdItemFormSectionNextEvent } from '../../helper/ad-item-form-types';
import FormHeaderSnippet from './common/form-header-snippet.component';

interface BudgetFormProps {
  expanded?: boolean;
  onNext: AdItemFormSectionNextEvent;
}

const BudgetForm: React.FC<BudgetFormProps> = ({ onNext, expanded = false }) => {
  const { isViewMode, isEditMode } = useAdItemFormStatus();
  const { isAdvertiser } = useUser();
  const { account, timeZone } = useAccount();
  const { isDailyUpperLimitEnabled } = useConfigs();

  const { values, touched, errors, handleChange, setFieldValue, validateField, setValues, submitCount } =
    useFormikContext<AdItemFormInput>();

  const {
    walletList,
    isLoading: isLoadingWallet,
    handleScroll: handleWalletScroll,
    handleSearch: handleWalletSearch,
  } = useApplicableWalletFormCampaign({
    enableFetch: expanded,
    options: {
      startDate: DateUtils.getStartDateInUTC(values.startDate, timeZone) as string,
      endDate: DateUtils.getEndDateInUTC(values.endDate, timeZone) as string,
      advertiserId: values.advertiserId as string,
      ...(values.id && {
        adItemId: values.id,
      }),
    },
  });

  const biddingOptions = useMemo(() => {
    return isAdvertiser
      ? [GOAL_OPTIONS.CPC]
      : [
          GOAL_OPTIONS.CPM,
          GOAL_OPTIONS.CPC,
          {
            ...GOAL_OPTIONS.FLAT_RATE,
            additionalProps: {
              disabled: !!values.dailyUpperLimitFlag || isViewMode || isEditMode,
            },
          },
        ];
  }, [isAdvertiser, values.dailyUpperLimitFlag, isViewMode, isEditMode]);

  const baseNumberInputProps: any = {
    type: 'number',
    step: 'any',
    pattern: '[0-9]+(.[0-9]+)?',
    onWheel: (e: any) => e.currentTarget.blur(),
    min: '0',
    placeholder: '0.00',
    iconProps: {
      start: [{ icon: <Typography>$</Typography> }],
      end: [{ icon: <Typography>{account?.currency}</Typography> }],
    },
  };

  const getDateRangeForWallet = () => {
    if (values.wallet?.startDate && values.wallet?.endDate) {
      const toTZ = (date: string) => DateTimeParser.utc(date).tz(timeZone);

      const startDate = toTZ(values.wallet.startDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);
      const endDate = !DateUtils.isEOD(values.wallet.endDate, timeZone)
        ? toTZ(values.wallet?.endDate).add(1, 'second').format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
        : toTZ(values.wallet?.endDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);
      return `${startDate} - ${endDate}`;
    }
    return '';
  };

  const requiredFieldErrors = useMemo(() => {
    return Object.keys(errors).filter(key => {
      if (key === 'dailyUpperLimitAmount') {
        return values.dailyUpperLimitFlag;
      }
      return key in REQUIRED_BUDGET_LABELS;
    });
  }, [errors, values.dailyUpperLimitFlag]);

  return (
    <div className={styles.container}>
      <div className={styles.body_container}>
        {submitCount > 0 && requiredFieldErrors.length > 0 && (
          <div className={styles.error_banner}>
            <Typography fontSize="sm" color={carterColors['red-700']}>
              {`${requiredFieldErrors.length} missing required field${requiredFieldErrors.length > 1 ? 's' : ''}: `}
              {requiredFieldErrors.map((field, index) => (
                <strong key={field}>
                  {REQUIRED_BUDGET_LABELS[field as keyof typeof REQUIRED_BUDGET_LABELS] || field}
                  {index < requiredFieldErrors.length - 1 ? ', ' : ''}
                </strong>
              ))}
            </Typography>
          </div>
        )}
        <FormHeaderSnippet
          icon={<Landmark />}
          title="Allot Budget and Bid Strategy to this Ad Item"
          subTitle="Funding the ad item. *"
        />
        <div className={styles.section_container}>
          <div className={styles.row_container}>
            <Field
              label="Select Wallet"
              required
              className={styles.full_width}
              errorMessage={errors.wallet}
              moreInfo="The ad spending will be deducted from the selected wallet"
            >
              <SingularAutoComplete
                options={walletList}
                value={values.wallet}
                disabled={isViewMode}
                handleScroll={handleWalletScroll}
                handleSearch={handleWalletSearch}
                maxLength="256"
                renderInputProps={{
                  placeholder: 'Select Wallet',
                  helperText: values.wallet ? (
                    <div className={styles.wallet_notes_wrapper}>
                      {values.wallet?.currentBalance !== undefined ? (
                        <Typography variant="caption-medium" color={carterColors['text-800']}>
                          {`Current Balance: ${numericHelper(values.wallet?.currentBalance, {
                            append: '$',
                            appendPosition: 'start',
                            defaultValue: '0',
                            trimTo: 5,
                            includeZero: true,
                          })}`}
                        </Typography>
                      ) : (
                        <div />
                      )}
                      {values.wallet.startDate && values.wallet.endDate && (
                        <Typography variant="caption-medium" color={carterColors['text-800']}>
                          Available From: {getDateRangeForWallet()}
                        </Typography>
                      )}
                    </div>
                  ) : undefined,
                }}
                autoCompleteProps={{
                  loading: isLoadingWallet,
                  size: 'small',
                  getOptionLabel: option => option.name,
                  renderOption: ({ key, ...renderProps }: any, option) => (
                    <li key={key} {...renderProps}>
                      <Typography>
                        {`${truncateString(option.name, 50)} | ${numericHelper(option?.currentBalance, {
                          append: CURRENCY[option?.currency as keyof typeof CURRENCY],
                          appendPosition: 'start',
                          defaultValue: '0',
                          trimTo: 5,
                          includeZero: true,
                        })} USD`}
                      </Typography>
                    </li>
                  ),
                  loadingText: '',
                  isOptionEqualToValue: (option, value) => Number(option.id) === Number(value.id),
                  onChange: async (_, value) => {
                    await setFieldValue('wallet', value);
                    validateField('wallet');
                  },
                }}
                testId="aditem-wallet-dropdown"
              />
            </Field>
            <Field
              label="Bidding Strategy"
              required
              errorMessage={touched.goalType && errors.goalType}
              className={styles.full_width}
              moreInfo="Optimize your bids towards your ad strategy"
            >
              <CarterRadioGroup
                radioFirst
                value={values.goalType}
                disabled={isEditMode || isViewMode}
                className={styles.radio_wrapper}
                onValueChange={newValue => {
                  if (newValue === GoalType.FlatRate) {
                    if (values.pacingWeight === PacingWeight.Uniform) {
                      showAlert({
                        title:
                          'You have selected Bid Type as Flat rate due to this Ad Pacing is changed to ASAP, please review the settings before submitting',
                        autoCloseDuration: 10000,
                        variant: 'warning',
                      });
                    }
                    setValues(prev => ({
                      ...prev,
                      goalType: newValue,
                      goalTarget: 0.01,
                      bidType: BidType.Fixed,
                      pacingWeight: PacingWeight.Asap,
                      dailyUpperLimitAmount: null,
                      dailyUpperLimitFlag: false,
                    }));
                  } else {
                    setFieldValue('goalType', newValue);
                  }
                }}
                options={biddingOptions}
              />
            </Field>
          </div>
          <div>
            <div className={styles.row_container}>
              <Field
                label="Ad Item Budget"
                required
                className={styles.full_width}
                errorMessage={
                  values.budgetType === BudgetType.Daily
                    ? errors.perDayBudget || errors.totalBudget
                    : errors.totalBudget
                }
                moreInfo="Define how would you like to allocate the ad spending"
              >
                <div className={styles.row_item}>
                  <CarterRadioGroup
                    radioFirst
                    value={values.budgetType}
                    onValueChange={newValue => {
                      setValues(prev => ({
                        ...prev,
                        budgetType: newValue,
                        dailyUpperLimitFlag: false,
                        dailyUpperLimitAmount: null,
                      }));
                      setFieldValue('budgetType', newValue);
                    }}
                    options={BUDGET_OPTIONS}
                    disabled={isViewMode}
                    className={styles.radio_wrapper}
                  />
                  <CarterInput
                    {...baseNumberInputProps}
                    name={values.budgetType === BudgetType.Daily ? 'perDayBudget' : 'totalBudget'}
                    value={values.budgetType === BudgetType.Daily ? values.perDayBudget : values.totalBudget}
                    onChange={handleChange}
                    disabled={isViewMode}
                    width="100%"
                    min={0}
                    onKeyDown={PreventNegative}
                    data-testid={
                      values.budgetType === BudgetType.Daily ? 'aditem-daily-budget-input' : 'aditem-total-budget-input'
                    }
                  />
                </div>
              </Field>

              {values.budgetType === BudgetType.Lifetime && isDailyUpperLimitEnabled ? (
                <Field
                  label="Daily Spend Target (Optional)"
                  errorMessage={errors.dailyUpperLimitAmount}
                  className={styles.full_width}
                >
                  <div className={styles.row_item}>
                    <CarterRadioGroup
                      radioFirst
                      value={values.dailyUpperLimitFlag ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                      disabled={
                        isViewMode || values.goalType === GoalType.FlatRate || values.pacingWeight === PacingWeight.Asap
                      }
                      onValueChange={newValue => {
                        setValues(prev => ({
                          ...prev,
                          dailyUpperLimitFlag: newValue === BOOLEAN_ENUM.YES,
                          dailyUpperLimitAmount: null,
                        }));
                      }}
                      options={BOOLEAN_OPTIONS}
                      className={styles.radio_wrapper}
                    />
                    <CarterInput
                      name="dailyUpperLimitAmount"
                      value={values.dailyUpperLimitAmount ?? ''}
                      onChange={handleChange}
                      min={0}
                      disabled={!values.dailyUpperLimitFlag || isViewMode}
                      onKeyDown={PreventNegative}
                      data-testid="aditem-upper-limit-input"
                      {...baseNumberInputProps}
                    />
                  </div>
                </Field>
              ) : (
                <div className={styles.full_width} />
              )}
            </div>
            <div className={styles.half_width}>
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                Set a <strong>Lifetime Budget</strong> (recommended) to cap total spend over the ad item's duration, or
                choose <strong>Daily Budget</strong> to allocate spend per day. Delivery pauses once the set budget
                (daily or total) is reached. Lifetime Budget includes an optional <strong>Daily Spend Target</strong> to
                control daily pacing within the total budget to Front-load spending.
              </Typography>
            </div>
          </div>
          <Field
            label="Bid Type"
            required
            errorMessage={errors.bidType}
            moreInfo="Choose how to bid in the auction for the ad space"
          >
            <CarterRadioGroup
              value={values.bidType}
              radioFirst
              className={styles.radio_wrapper}
              disabled={values.goalType === GoalType.FlatRate || isViewMode}
              onValueChange={newValue => {
                setValues(prevValues => ({
                  ...prevValues,
                  bidType: newValue,
                  maxBidAmount: 0,
                }));
              }}
              options={BID_TYPE_OPTIONS}
            />
          </Field>
          <div className={styles.goal_wrapper}>
            <div className={styles.goal_row}>
              <Field label="Goal Bid" required errorMessage={errors.goalTarget}>
                <CarterInput
                  value={values.goalTarget}
                  name="goalTarget"
                  width="100%"
                  min={0}
                  disabled={values.goalType === GoalType.FlatRate || isViewMode}
                  onKeyDown={PreventNegative}
                  onChange={handleChange}
                  {...baseNumberInputProps}
                  data-testid="aditem-goal-input"
                />
              </Field>
              <Typography variant="caption-regular" verticalPadding="8px" color={carterColors['text-500']}>
                Set a <strong>Goal Bid</strong> to guide the platform toward a desired outcome (e.g., CPC, CPM), while
                the <strong>Max Bid</strong> defines the highest amount you're willing to pay per impression or click.
                The system aims to meet your goal but will never exceed the Max Bid.
              </Typography>
            </div>
            {values.bidType !== BidType.Fixed ? (
              <Field
                label="Max Bid"
                errorMessage={touched.maxBidAmount && errors.maxBidAmount}
                className={styles.goal_row}
              >
                <CarterInput
                  {...baseNumberInputProps}
                  value={values.maxBidAmount}
                  name="maxBidAmount"
                  min={0}
                  disabled={isViewMode}
                  onKeyDown={PreventNegative}
                  onChange={handleChange}
                  data-testid="aditem-bid-amount-input"
                />
              </Field>
            ) : (
              <div className={styles.goal_row} />
            )}
          </div>
        </div>
      </div>
      <div className={styles.button_wrapper}>
        <Button size="small" label="Next" onClick={() => onNext({ budget: false, targeting: true }, 'targeting')} />
      </div>
    </div>
  );
};

export default BudgetForm;
