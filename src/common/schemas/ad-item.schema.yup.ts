import { BidType, BudgetType } from 'types';
import * as yup from 'yup';
import DateTimeParser from '@/lib/date-time-parser';
import { getAdItemDayDifference, MAX_BUDGET_AMOUNT } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';

const MESSAGE = {
  NAME: 'Please Enter Ad Item Name',
  TYPE: 'Please select Ad Item type',
  START_DATE: { PAST: 'Start Date can not be in the past', REQUIRED: 'Start date is required' },
  END_DATE: {
    FUTURE: 'End date time need to be greater than current date time',
    START_DATE: 'End date time must be after start date',
    DURATION: 'Ad Item duration must be at least 1 hour',
    REQUIRED: 'End date is required and should be greater than start date',
  },
  PLATFORM: {
    MIN: 'Please select at least (1) Platform.',
    REQUIRED: 'Please select Platform',
  },
  PAGE_TYPE: {
    MIN: 'Please select at least (1) Page Type.',
    REQUIRED: 'Please select Page Type',
  },
  AD_SIZE: {
    MIN: 'Please select at least (1) Creative Size',
    REQUIRED: 'Please select Creative Size',
  },
  PACING_WEIGHT: 'Please select Pacing Weight',
  PRIORITY: 'Please select Ad-item priority',
  FREQ_CAP: {
    VALID: 'Frequency per user should be a valid number',
    MIN: 'Frequency per user should be more than 0',
    REQUIRED: 'Please enter frequency per user',
  },
  AD_SLOT: {
    MIN: 'Please select at least (1) Ad Unit/Placement',
    REQUIRED: 'Please select Ad Unit/Placement',
  },
  wALLET: {
    REQUIRED: 'Please select Wallet',
  },
  SHARED_WALLET: {
    REQUIRED: 'Please select Shared Wallet',
  },
  BUDGET_TYPE: 'Please select Budget Type',
  GOAL_TYPE: 'Please select Goal Type',
  BID_TYPE: 'Please select Bid Type',
  BID_AMOUNT: {
    VALID: 'Please enter a valid bid amount',
    POSITIVE: 'Max Bid amount should be more than 0',
    GOAL_COMPARE: 'Max Bid amount should be more than goal',
    REQUIRED: 'Max Bid amount is required',
  },
  GOAL_TARGET: {
    VALID: 'Please enter a valid Goal Target',
    POSITIVE: 'Goal Target should be more than 0',
    REQUIRED: 'Please enter Goal Target',
  },
  DAILY_UPPER_LIMIT_AMOUNT: {
    REQUIRED: 'Daily Upper Limit is required',
  },
};

export const adItemFormSchema = yup.object().shape({
  name: yup.string().required(MESSAGE.NAME),
  type: yup.string().required(MESSAGE.TYPE),
  startDate: yup
    .string()
    .test('start-date-past', MESSAGE.START_DATE.PAST, function (value) {
      const { id } = this.parent;
      if (id) {
        return true;
      }
      return DateTimeParser().subtract(1, 'minutes').isBefore(DateTimeParser(value));
    })
    .required(MESSAGE.START_DATE.REQUIRED),
  endDate: yup
    .string()
    .test('future-end-date', MESSAGE.END_DATE.FUTURE, value => {
      return DateTimeParser(value).isAfter(DateTimeParser());
    })
    .test('end-date-check', MESSAGE.END_DATE.START_DATE, function (endDate) {
      const { startDate } = this.parent;
      return DateTimeParser(startDate).isBefore(endDate);
    })
    .test('hour-diff-check', MESSAGE.END_DATE.DURATION, function (endDate) {
      const { startDate } = this.parent;
      return DateTimeParser(endDate).diff(startDate, 'hour') >= 1;
    })
    .required(MESSAGE.END_DATE.REQUIRED),
  platformIds: yup.array().min(1, MESSAGE.PLATFORM.MIN).required(),
  pageType: yup.array().min(1, MESSAGE.PAGE_TYPE.MIN).required(MESSAGE.PAGE_TYPE.REQUIRED),
  adSize: yup.array().min(1, MESSAGE.AD_SIZE.MIN).required(MESSAGE.AD_SIZE.REQUIRED),
  priority: yup.string().required(MESSAGE.PRIORITY),
  pacingWeight: yup.string().required(MESSAGE.PACING_WEIGHT),
  customId: yup.string().nullable(),
  isFreqCapEnabled: yup.boolean(),
  freqCapPerUser: yup.number().when('isFreqCapEnabled', {
    is: true,
    then: schema =>
      schema
        .integer(MESSAGE.FREQ_CAP.VALID)
        .min(0.0001, 'Frequency Per User should be larger than 0 if frequency capping is enabled')
        .required(MESSAGE.FREQ_CAP.REQUIRED),
  }),
  isConquest: yup.boolean(),
  adSlotIds: yup.array().when('placementIds', {
    is: (placementIds: any) => {
      // Check if adSlotIds and placementIds are both empty arrays
      return !placementIds || (Array.isArray(placementIds) && placementIds.length === 0);
    },
    then: schema => schema.min(1, MESSAGE.AD_SLOT.MIN).required(MESSAGE.AD_SLOT.REQUIRED),
  }),
  placementIds: yup.array(),

  // Budget Section,
  wallet: yup.object().typeError(MESSAGE.wALLET.REQUIRED).required(MESSAGE.wALLET.REQUIRED),
  budgetType: yup.string().required(MESSAGE.BUDGET_TYPE),
  goalType: yup.string().required(MESSAGE.GOAL_TYPE),
  bidType: yup.string().required(MESSAGE.BID_TYPE),
  goalTarget: yup
    .number()
    .typeError(MESSAGE.GOAL_TARGET.VALID)
    .min(0.0001, MESSAGE.GOAL_TARGET.POSITIVE)
    .required(MESSAGE.GOAL_TARGET.REQUIRED)
    .test('goal-target-budget-check', 'Goal Bid cannot exceed the total budget', function (value) {
      const { budgetType, totalBudget, perDayBudget, startDate, endDate } = this.parent;
      if (!value) return true; // Let required validation handle empty values

      const isDaily = budgetType === BudgetType.Daily;
      const numberOfDays = isDaily ? getAdItemDayDifference(startDate, endDate) : 1;
      const budgetAmount = isDaily ? numberOfDays * Number(perDayBudget ?? 0) : Number(totalBudget);
      if (!budgetAmount) return true; // Let budget validation handle empty budget

      return Number(value) <= Number(budgetAmount);
    })
    .test(
      'goal-target-daily-limit-check',
      'Goal target should be less than Daily Spend Target Amount',
      function (value) {
        const { dailyUpperLimitFlag, dailyUpperLimitAmount } = this.parent;

        if (!dailyUpperLimitFlag || !dailyUpperLimitAmount || !value) return true;

        return Number(value) < Number(dailyUpperLimitAmount);
      },
    ),
  maxBidAmount: yup.number().when('bidType', {
    is: BidType.Dynamic,
    then: schema =>
      schema
        .min(0, MESSAGE.BID_AMOUNT.POSITIVE)
        .test('amount-validation', MESSAGE.BID_AMOUNT.GOAL_COMPARE, function (bidAmount) {
          const { goalTarget } = this.parent;
          return Number(bidAmount) > Number(goalTarget);
        })
        .required(MESSAGE.BID_AMOUNT.REQUIRED),
  }),
  perDayBudget: yup.number().when('budgetType', {
    is: BudgetType.Daily,
    then: schema =>
      schema
        .typeError('Please enter a valid budget amount')
        .min(0.0001, 'Budget amount should be more than 0')
        .max(MAX_BUDGET_AMOUNT, 'Budget exceeds allowed maximum')
        .required('Daily Budget is required'),
  }),
  totalBudget: yup.number().when('budgetType', {
    is: BudgetType.Lifetime,
    then: schema =>
      schema
        .typeError('Please enter a valid budget amount')
        .min(0.0001, 'Budget amount should be more than 0')
        .max(MAX_BUDGET_AMOUNT, 'Budget exceeds allowed maximum')
        .required('Budget is required'),
  }),
  dailyUpperLimitFlag: yup.boolean(),
  dailyUpperLimitAmount: yup.string().when('dailyUpperLimitFlag', {
    is: true,
    then: schema =>
      schema
        .required(MESSAGE.DAILY_UPPER_LIMIT_AMOUNT.REQUIRED)
        .typeError(MESSAGE.DAILY_UPPER_LIMIT_AMOUNT.REQUIRED)
        .test(
          'max-upper-limit',
          'Daily Spend Target exceeds allowed maximum',
          value => !value || Number(value) <= MAX_BUDGET_AMOUNT,
        )
        .test(
          'daily-upper-limit-validation',
          'Upper Limit Amount should be more than per day consumption',
          function (value) {
            const { budgetType, totalBudget, perDayBudget, startDate, endDate } = this.parent;

            const dailyUpperLimitAmount = Number(value);

            const isDaily = budgetType === BudgetType.Daily;
            if (!isDaily) {
              const numberOfDays = getAdItemDayDifference(startDate, endDate);
              const minimumLimit = totalBudget / numberOfDays;
              if (dailyUpperLimitAmount < minimumLimit) {
                return this.createError({
                  message: `Upper Limit Amount should be more than per day consumption (ie. ${minimumLimit.toFixed(
                    3,
                  )})`,
                });
              }
              const calculatedAmount = isDaily ? numberOfDays * Number(perDayBudget ?? 0) : Number(totalBudget);
              if (dailyUpperLimitAmount > calculatedAmount) {
                return this.createError({
                  message: 'Upper Limit Amount can not be more than Total Budget',
                });
              }
            }

            return true;
          },
        ),
    otherwise: schema => schema.nullable().optional(),
  }),

  // Targeting Section
  keyValues: yup.array().of(
    yup.object().shape({
      name: yup.string(),
      targetingKey: yup.string(),
      type: yup.string(),
      values: yup
        .array()
        .test(
          'key-value-complete',
          'Please complete the Key/Value targeting setup by selecting values for "equals to"',
          function (values) {
            const { name } = this.parent;
            if (name && name.trim() !== '') {
              return Boolean(values && values.length > 0);
            }
            return true;
          },
        ),
      options: yup.array(),
    }),
  ),
});

export const autoFillTargetingSchema = yup.object().shape({
  creativeTargeting: yup.array().when('targetedAt', {
    is: 'creative',
    then: schema => schema.of(yup.object().shape({ name: yup.string().required('Creative Name is required') })),
  }),
});
