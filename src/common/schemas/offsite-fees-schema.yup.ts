import * as yup from 'yup';
import { EnumOffsiteInvoiceTerm, EnumOffsitePaymentTerm } from 'types';

const ERROR_MESSAGES = {
  PERCENTAGE: {
    INVALID: 'Please enter a valid percentage',
    REQUIRED: 'Percentage is required',
    MIN: 'Percentage cannot be negative',
    MAX: 'Percentage cannot exceed 100',
  },
  PLATFORM_FEE_PERCENTAGE: {
    INVALID: 'Please enter a valid percentage',
    REQUIRED: 'Percentage is required',
    MIN: 'Percentage cannot be negative',
    MAX: 'Percentage cannot exceed 100',
  },
  AMOUNT: {
    INVALID: 'Please enter a valid amount',
    REQUIRED: 'Amount is required',
    MIN: 'Amount cannot be negative',
    MAX_GREATER_THAN_MIN: 'Max must be greater than min',
    REQUIRED_FOR_NON_LAST_TIER: 'Max month spend is required',
    MUST_BE_NULL_FOR_LAST_TIER: 'Last tier must not have a max month spend',
    NEXT_TIER_MIN: 'Tier min must equal previous tier max',
    FIRST_TIER_MIN: 'First tier must start at 0',
  },
  PAYMENT_TERM: 'Payment term is required',
  INVOICE_TERM: 'Invoice term is required',
};

const PERCENTAGE_VALUE_REGEX = /^\d+(\.\d{1,3})?$/;
const PLATFORM_FEE_PERCENTAGE_VALUE_REGEX = /^\d+(\.\d{1,2})?$/;
const AMOUNT_VALUE_REGEX = /^\d+(\.\d{1,2})?$/;

const parseNumericValue = (value: string | null | undefined): number => {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isNaN(parsed) ? Number.NaN : parsed;
};

const getNextTierMinFromMax = (maxMonthSpendDollar: string): number => parseNumericValue(maxMonthSpendDollar);

const createPercentageSchema = (label: string) =>
  yup
    .string()
    .required(`${label} ${ERROR_MESSAGES.PERCENTAGE.REQUIRED.toLowerCase()}`)
    .test('is-valid-percentage', ERROR_MESSAGES.PERCENTAGE.INVALID, value => {
      if (!value) return false;
      return PERCENTAGE_VALUE_REGEX.test(value);
    })
    .test('min-percentage', ERROR_MESSAGES.PERCENTAGE.MIN, value => parseNumericValue(value) >= 0)
    .test('max-percentage', ERROR_MESSAGES.PERCENTAGE.MAX, value => parseNumericValue(value) <= 100);

const createPlatformFeePercentageSchema = (label: string) =>
  yup
    .string()
    .required(`${label} ${ERROR_MESSAGES.PLATFORM_FEE_PERCENTAGE.REQUIRED.toLowerCase()}`)
    .test('is-valid-percentage', ERROR_MESSAGES.PLATFORM_FEE_PERCENTAGE.INVALID, value => {
      if (!value) return false;
      return PLATFORM_FEE_PERCENTAGE_VALUE_REGEX.test(value);
    })
    .test('min-percentage', ERROR_MESSAGES.PLATFORM_FEE_PERCENTAGE.MIN, value => parseNumericValue(value) >= 0)
    .test('max-percentage', ERROR_MESSAGES.PLATFORM_FEE_PERCENTAGE.MAX, value => parseNumericValue(value) <= 100);

const createAmountSchema = (label: string, required = true) => {
  const schema = required
    ? yup.string().required(`${label} ${ERROR_MESSAGES.AMOUNT.REQUIRED.toLowerCase()}`)
    : yup.string().nullable();

  return schema
    .test('is-valid-amount', ERROR_MESSAGES.AMOUNT.INVALID, value => {
      if (value == null || value === '') return !required;
      return AMOUNT_VALUE_REGEX.test(value);
    })
    .test('min-amount', ERROR_MESSAGES.AMOUNT.MIN, value => {
      if (value == null || value === '') return true;
      return parseNumericValue(value) >= 0;
    });
};

const offsitePlatformFeeTierSchema = yup.object().shape({
  tierIndex: yup.string().required(),
  minMonthSpendDollar: createAmountSchema('Min month spend'),
  maxMonthSpendDollar: yup
    .string()
    .nullable()
    .test('is-valid-amount', ERROR_MESSAGES.AMOUNT.INVALID, value => {
      if (value == null || value === '') return true;
      return AMOUNT_VALUE_REGEX.test(value);
    })
    .test('min-amount', ERROR_MESSAGES.AMOUNT.MIN, value => {
      if (value == null || value === '') return true;
      return parseNumericValue(value) >= 0;
    })
    .test('max-greater-than-min', ERROR_MESSAGES.AMOUNT.MAX_GREATER_THAN_MIN, function (value) {
      if (value == null || value === '') return true;

      const minMonthSpendDollar = this.parent.minMonthSpendDollar as string | undefined;
      return parseNumericValue(value) > parseNumericValue(minMonthSpendDollar);
    }),
  ownFeePct: createPlatformFeePercentageSchema('Own seat fee'),
  carterFeePct: createPlatformFeePercentageSchema('Carter seat fee'),
});

const platformFeeTiersSchema = yup
  .array()
  .of(offsitePlatformFeeTierSchema)
  .required()
  .test('first-tier-starts-at-zero', ERROR_MESSAGES.AMOUNT.FIRST_TIER_MIN, tiers => {
    if (!tiers?.length) return true;
    return parseNumericValue(tiers[0]?.minMonthSpendDollar) === 0;
  })
  .test('non-last-tiers-have-max', ERROR_MESSAGES.AMOUNT.REQUIRED_FOR_NON_LAST_TIER, tiers => {
    if (!tiers?.length) return true;

    return tiers.slice(0, -1).every(tier => tier.maxMonthSpendDollar != null && tier.maxMonthSpendDollar !== '');
  })
  .test(
    'last-tier-finite-max-required',
    ERROR_MESSAGES.AMOUNT.REQUIRED_FOR_NON_LAST_TIER,
    tiers => {
      if (!tiers?.length) return true;
      const lastTier = tiers.at(-1);
      // null = infinity (allowed). Empty string = finite mode without a value (invalid).
      return lastTier?.maxMonthSpendDollar !== '';
    },
  )
  .test('tier-min-follows-previous-max', ERROR_MESSAGES.AMOUNT.NEXT_TIER_MIN, function (tiers) {
    if (!tiers?.length) return true;

    for (let index = 1; index < tiers.length; index += 1) {
      const previousTier = tiers[index - 1];
      const currentTier = tiers[index];
      const previousMax = previousTier?.maxMonthSpendDollar;

      if (previousMax == null || previousMax === '') {
        return this.createError({
          path: `${this.path}[${index - 1}].maxMonthSpendDollar`,
          message: ERROR_MESSAGES.AMOUNT.REQUIRED_FOR_NON_LAST_TIER,
        });
      }

      const expectedMin = getNextTierMinFromMax(String(previousMax));
      const actualMin = parseNumericValue(currentTier?.minMonthSpendDollar);

      if (actualMin !== expectedMin) {
        return this.createError({
          path: `${this.path}[${index}].minMonthSpendDollar`,
          message: ERROR_MESSAGES.AMOUNT.NEXT_TIER_MIN,
        });
      }
    }

    return true;
  });

export const offsiteFeesValidationSchema = yup.object().shape({
  mediaHostingFee: yup
    .object()
    .shape({
      mediaFeePct: createPercentageSchema('Media fee'),
      paymentTerm: yup
        .mixed<EnumOffsitePaymentTerm>()
        .oneOf(Object.values(EnumOffsitePaymentTerm), ERROR_MESSAGES.PAYMENT_TERM)
        .required(ERROR_MESSAGES.PAYMENT_TERM),
      invoiceTerm: yup
        .mixed<EnumOffsiteInvoiceTerm>()
        .oneOf(Object.values(EnumOffsiteInvoiceTerm), ERROR_MESSAGES.INVOICE_TERM)
        .required(ERROR_MESSAGES.INVOICE_TERM),
      displayCpmFeeDollar: createAmountSchema('Display CPM fee'),
      videoCpmFeeDollar: createAmountSchema('Video CPM fee'),
      nativeCpmFeeDollar: createAmountSchema('Native CPM fee'),
      ctvCpmFeeDollar: createAmountSchema('CTV CPM fee'),
      audioCpmFeeDollar: createAmountSchema('Audio CPM fee'),
    })
    .required(),
  platformFeeTiers: platformFeeTiersSchema,
});
