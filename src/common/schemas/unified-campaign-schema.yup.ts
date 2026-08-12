import * as yup from 'yup';
import DateTimeParser from '@/lib/date-time-parser';

export const MESSAGE = {
  OBJECTIVE: 'Objective is required',
  WALLET: 'Wallet is required',
  BUDGET: {
    VALID: 'Budget must be a valid number',
    POSITIVE: 'Budget must be greater than 0',
    REQUIRED: 'Budget is required',
    DECIMAL_PLACES: 'Budget amount cannot have more than 2 decimal places',
    LESS_THAN_AD_ITEMS: 'Campaign budget must not be less than the total budget of its ad items',
    INSUFFICIENT_WALLET_BALANCE: 'Wallet does not have enough balance.',
  },
  START_DATE: { PAST: 'Start Date can not be in the past', REQUIRED: 'Start date is required' },
  END_DATE: {
    FUTURE: 'End date time need to be greater than current date time',
    START_DATE: 'End date time must be after start date',
    DURATION: 'Ad Item duration must be at least 1 hour',
    REQUIRED: 'End date is required and should be greater than start date',
  },
};

export const getWalletBudgetImpact = ({
  totalBudget,
  campaignTotalBudget,
  walletId,
  campaignWalletId,
}: {
  totalBudget?: number | null;
  campaignTotalBudget?: number | null;
  walletId?: string | null;
  campaignWalletId?: string | null;
}) => {
  const enteredBudget = Number(totalBudget ?? 0);
  const isSameWallet = !!walletId && !!campaignWalletId && Number(walletId) === Number(campaignWalletId);
  if (isSameWallet) {
    return Number((enteredBudget - Number(campaignTotalBudget ?? 0)).toFixed(5));
  }
  return Number(enteredBudget.toFixed(5));
};

const walletBalanceTest = function (this: yup.TestContext, wallet: any) {
  const { totalBudget, campaignTotalBudget, campaignWalletId } = this.parent as {
    totalBudget?: number;
    campaignTotalBudget?: number;
    campaignWalletId?: string;
  };
  if (!wallet?.id || totalBudget === null || totalBudget === undefined) return true;
  const amountNeeded = getWalletBudgetImpact({
    totalBudget,
    campaignTotalBudget,
    walletId: wallet.id,
    campaignWalletId,
  });
  return Number(wallet.currentBalance) >= amountNeeded;
};

export const getUnifiedCampaignSchema = (enableOffsiteWallet: boolean) =>
  yup.object().shape({
    name: yup
      .string()
      .max(300, 'Campaign name can not exceed more than 300 characters')
      .required('Campaign name is required'),
    brandId: yup.string().required('Advertiser is required'),
    objective: yup.string().required(MESSAGE.OBJECTIVE),
    isOptimize: yup.boolean().required('Optimize is required'),
    managers: yup.array(),
    wallet: yup
      .mixed()
      .nullable()
      .test('wallet-required', MESSAGE.WALLET, function (wallet) {
        if (!enableOffsiteWallet) return true;
        return !!wallet?.id;
      })
      .test('wallet-balance', MESSAGE.BUDGET.INSUFFICIENT_WALLET_BALANCE, walletBalanceTest),
    totalBudget: yup
      .number()
      .typeError(MESSAGE.BUDGET.VALID)
      .required(MESSAGE.BUDGET.REQUIRED)
      .positive(MESSAGE.BUDGET.POSITIVE)
      .test('decimal-places', MESSAGE.BUDGET.DECIMAL_PLACES, function (value) {
        if (value === null || value === undefined) return true;
        const decimalString = value.toString();
        const decimalPart = decimalString.split('.')[1];
        return !decimalPart || decimalPart.length <= 2;
      }),
    startDate: yup
      .mixed()
      .nullable()
      .test('start-date-required', MESSAGE.START_DATE.REQUIRED, function (value) {
        return value !== null && value !== undefined && value !== '';
      })
      .test('start-date-past', MESSAGE.START_DATE.PAST, function (value) {
        const { id } = this.parent;
        if (id || !value) {
          return true;
        }
        return DateTimeParser().subtract(1, 'minutes').isBefore(DateTimeParser(value));
      }),
    endDate: yup
      .mixed()
      .nullable()
      .test('end-date-required', MESSAGE.END_DATE.REQUIRED, function (value) {
        return value !== null && value !== undefined && value !== '';
      })
      .test('future-end-date', MESSAGE.END_DATE.FUTURE, function (value) {
        if (!value) return true;
        return DateTimeParser(value).isAfter(DateTimeParser());
      })
      .test('end-date-check', MESSAGE.END_DATE.START_DATE, function (endDate) {
        const { startDate } = this.parent;
        if (!endDate || !startDate) return true;
        return DateTimeParser(startDate).isBefore(endDate);
      })
      .test('hour-diff-check', MESSAGE.END_DATE.DURATION, function (endDate) {
        const { startDate } = this.parent;
        if (!endDate || !startDate) return true;
        return DateTimeParser(endDate).diff(startDate, 'hour') >= 1;
      }),
  });

export const getUnifiedCampaignEditSchema = (enableOffsiteWallet: boolean) =>
  yup.object().shape({
    name: yup
      .string()
      .max(300, 'Campaign name can not exceed more than 300 characters')
      .required('Campaign name is required'),
    brandId: yup.string().required('Advertiser is required'),
    objective: yup.string().required(MESSAGE.OBJECTIVE),
    isOptimize: yup.boolean().required('Optimize is required'),
    managers: yup.array(),
    wallet: yup
      .mixed()
      .nullable()
      .test('wallet-required', MESSAGE.WALLET, function (wallet) {
        if (!enableOffsiteWallet) return true;
        return !!wallet?.id;
      })
      .test('wallet-balance', MESSAGE.BUDGET.INSUFFICIENT_WALLET_BALANCE, walletBalanceTest),
    totalBudget: yup
      .number()
      .typeError(MESSAGE.BUDGET.VALID)
      .required(MESSAGE.BUDGET.REQUIRED)
      .positive(MESSAGE.BUDGET.POSITIVE)
      .test('decimal-places', MESSAGE.BUDGET.DECIMAL_PLACES, function (value) {
        if (value === null || value === undefined) return true;
        const decimalString = value.toString();
        const decimalPart = decimalString.split('.')[1];
        return !decimalPart || decimalPart.length <= 2;
      })
      .test('budget-vs-ad-items', function (value) {
        const { campaignAllottedBudget, hasAdItems } = this.parent as {
          campaignAllottedBudget?: number;
          hasAdItems?: boolean;
        };

        if (hasAdItems === false) return true;

        // Skip validation if no ad items budget or value is not provided
        if (value === null || value === undefined || !campaignAllottedBudget) return true;

        // Campaign budget must be >= total ad items budget
        if (value < campaignAllottedBudget) {
          return this.createError({
            message: `Campaign budget must not be less than the total budget of its ad items. Ad items total: ${campaignAllottedBudget.toFixed(
              2,
            )}, Requested: ${value.toFixed(2)}`,
          });
        }

        return true;
      }),
    startDate: yup
      .mixed()
      .nullable()
      .test('start-date-required', MESSAGE.START_DATE.REQUIRED, function (value) {
        return value !== null && value !== undefined && value !== '';
      }),
    endDate: yup
      .mixed()
      .nullable()
      .test('end-date-required', MESSAGE.END_DATE.REQUIRED, function (value) {
        return value !== null && value !== undefined && value !== '';
      })
      .test('end-date-check', MESSAGE.END_DATE.START_DATE, function (endDate) {
        const { startDate } = this.parent;
        if (!startDate || !endDate) return true;
        return DateTimeParser(startDate).isBefore(endDate);
      })
      .test('hour-diff-check', MESSAGE.END_DATE.DURATION, function (endDate) {
        const { startDate } = this.parent;
        if (!startDate || !endDate) return true;
        return DateTimeParser(endDate).diff(startDate, 'hour') >= 1;
      }),
  });
