import * as yup from 'yup';

const ERROR_MESSAGES = {
  PERCENTAGE: {
    INVALID: 'Please enter a valid percentage',
    REQUIRED: 'Percentage is required',
    MIN: 'Percentage cannot be negative',
    MAX: 'Percentage cannot exceed 100',
    DECIMALS: 'Percentage can have maximum 3 decimal places',
  },
  PLATFORM_FEE_PERCENTAGE: {
    INVALID: 'Please enter a valid percentage',
    REQUIRED: 'Percentage is required',
    MIN: 'Percentage cannot be negative',
    MAX: 'Percentage cannot exceed 100',
    DECIMALS: 'Percentage can have maximum 2 decimal places',
  },
  AMOUNT: {
    INVALID: 'Please enter a valid amount',
    REQUIRED: 'Amount is required',
    MIN: 'Amount cannot be negative',
    DECIMALS: 'Amount can have maximum 2 decimal places',
    MAX_GREATER_THAN_MIN: 'Max must be greater than min',
    REQUIRED_FOR_NON_LAST_TIER: 'Max ad delivery cost is required',
    MUST_BE_NULL_FOR_LAST_TIER: 'Last tier must not have a max ad delivery cost',
    NEXT_TIER_MIN: 'Tier min must equal previous tier max',
    FIRST_TIER_MIN: 'First tier must start at 0',
  },
  CHANNEL_CODE: 'Channel code is required',
  TIERS: 'At least one tier is required',
};

const PERCENTAGE_VALUE_REGEX = /^\d+(\.\d{1,3})?$/;
const PLATFORM_FEE_PERCENTAGE_VALUE_REGEX = /^\d+(\.\d{1,2})?$/;
const AMOUNT_VALUE_REGEX = /^\d+(\.\d{1,2})?$/;

const parseNumericValue = (value: string | null | undefined): number => {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isNaN(parsed) ? Number.NaN : parsed;
};

const getNextTierMinFromMax = (maxAdDeliveryCost: string): number => parseNumericValue(maxAdDeliveryCost);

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
  tierIndex: yup.number().min(1).required(),
  minAdDeliveryCost: createAmountSchema('Min ad delivery cost'),
  maxAdDeliveryCost: yup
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

      const minAdDeliveryCost = this.parent.minAdDeliveryCost as string | undefined;
      return parseNumericValue(value) > parseNumericValue(minAdDeliveryCost);
    }),
  ownFeePerc: createPlatformFeePercentageSchema('Own seat fee'),
  carterFeePerf: createPlatformFeePercentageSchema('Carter seat fee'),
});

const platformFeeTiersSchema = yup
  .array()
  .of(offsitePlatformFeeTierSchema)
  .min(1, ERROR_MESSAGES.TIERS)
  .required(ERROR_MESSAGES.TIERS)
  .test('first-tier-starts-at-zero', ERROR_MESSAGES.AMOUNT.FIRST_TIER_MIN, tiers => {
    if (!tiers?.length) return true;
    return parseNumericValue(tiers[0]?.minAdDeliveryCost) === 0;
  })
  .test('non-last-tiers-have-max', ERROR_MESSAGES.AMOUNT.REQUIRED_FOR_NON_LAST_TIER, tiers => {
    if (!tiers?.length) return true;

    return tiers.slice(0, -1).every(tier => tier.maxAdDeliveryCost != null && tier.maxAdDeliveryCost !== '');
  })
  .test('last-tier-has-no-max', ERROR_MESSAGES.AMOUNT.MUST_BE_NULL_FOR_LAST_TIER, tiers => {
    if (!tiers?.length) return true;

    const lastTier = tiers.at(-1);
    return lastTier?.maxAdDeliveryCost == null || lastTier.maxAdDeliveryCost === '';
  })
  .test('tier-min-follows-previous-max', ERROR_MESSAGES.AMOUNT.NEXT_TIER_MIN, function (tiers) {
    if (!tiers?.length) return true;

    for (let index = 1; index < tiers.length; index += 1) {
      const previousTier = tiers[index - 1];
      const currentTier = tiers[index];
      const previousMax = previousTier?.maxAdDeliveryCost;

      if (previousMax == null || previousMax === '') {
        return this.createError({
          path: `${this.path}[${index - 1}].maxAdDeliveryCost`,
          message: ERROR_MESSAGES.AMOUNT.REQUIRED_FOR_NON_LAST_TIER,
        });
      }

      const expectedMin = getNextTierMinFromMax(String(previousMax));
      const actualMin = parseNumericValue(currentTier?.minAdDeliveryCost);

      if (actualMin !== expectedMin) {
        return this.createError({
          path: `${this.path}[${index}].minAdDeliveryCost`,
          message: ERROR_MESSAGES.AMOUNT.NEXT_TIER_MIN,
        });
      }
    }

    return true;
  });

export const offsiteFeesValidationSchema = yup.object().shape({
  mediaFees: yup
    .array()
    .of(
      yup.object().shape({
        channelCode: yup.string().required(ERROR_MESSAGES.CHANNEL_CODE),
        feePerc: createPercentageSchema('Media fee'),
      }),
    )
    .required(),
  platformFees: yup
    .array()
    .of(
      yup.object().shape({
        channelCode: yup.string().required(ERROR_MESSAGES.CHANNEL_CODE),
        tiers: platformFeeTiersSchema,
      }),
    )
    .required(),
});
