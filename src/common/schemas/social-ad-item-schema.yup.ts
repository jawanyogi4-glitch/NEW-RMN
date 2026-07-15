import * as yup from 'yup';
import { ChannelCode, EnumDealType, UnifiedCampaign } from 'types';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';

export const MESSAGE = {
  NAME: 'Please Enter Ad Item Name',
  AD_TYPE: 'Please select Ad Type',
  BID_STRATEGY: 'Please select Bid Strategy',
  START_DATE: {
    PAST: 'Start Date can not be in the past',
    REQUIRED: 'Start date is required',
    CAMPAIGN_RANGE: 'Start date must be within the campaign start and end dates',
    BEFORE_CAMPAIGN_END: 'Start date must be before the campaign end date',
  },
  END_DATE: {
    FUTURE: 'End date time need to be greater than current date time',
    START_DATE: 'End date time must be after start date',
    DURATION: 'Ad Item duration must be at least 1 hour',
    REQUIRED: 'End date is required and should be greater than start date',
    CAMPAIGN_RANGE: 'End date must be within the campaign start and end dates',
    AFTER_CAMPAIGN_START: 'End date must be after the campaign start date',
  },
  BUDGET: {
    VALID: 'Please enter a valid budget amount',
    POSITIVE: 'Budget amount should be more than 0',
    REQUIRED: 'Budget is required',
    ONE_REQUIRED: 'Please specify either a daily budget or a lifetime budget',
    LIFETIME_GREATER_THAN_DAILY: 'Lifetime budget must be greater than daily budget',
    DECIMAL_PLACES: 'Budget amount cannot have more than 2 decimal places',
  },
  // PLATFORMS: {
  //   MIN: 'Please select at least (1) Platform.',
  //   REQUIRED: 'Please select Platform',
  // },
  DEVICES: {
    MIN: 'Please select at least (1) Device.',
    REQUIRED: 'Please select device',
    EMPTY: "Platforms can't be empty",
  },
  GEOGRAPHIES: {
    MIN: 'Please select at least (1) Geography.',
    REQUIRED: 'Please select Geography',
  },
  AGE: {
    MIN_REQUIRED: 'Please select min age',
    MAX_REQUIRED: 'Please select max age',
    MIN_VALID: 'Min age should be greater than or equal to 13',
    MAX_VALID: 'Max age should be less than or equal to 65',
    COMPARISON: 'Max age should be greater than min age',
  },
  GOAL_BID: 'Please enter a valid goal bid amount',
  BID_STRATEGY_GOAL_VALUE: 'Please enter a valid bid strategy goal value',
  GOAL_BID_DECIMAL_PLACES: 'Goal bid amount cannot have more than 2 decimal places',
  MAX_BID: 'Max bid amount should be more than 0',
  MAX_BID_DECIMAL_PLACES: 'Max bid amount cannot have more than 2 decimal places',
  FREQUENCY_CAP: 'Please enter a valid frequency cap',
  FREQUENCY_CAP_DURATION: 'Please enter a valid frequency cap duration',
  CAMPAIGN_ID: 'Campaign ID is required',
  CURRENCY: 'Please select currency',
  BUDGET_PACING: 'Please select budget pacing',
  DEAL_TYPE: 'Please select deal type',
  DEAL_DETAIL: {
    REQUIRED: 'Deal details are required for PMP and Preferred Deal',
    DEAL_IDS_REQUIRED: 'Deal IDs are required for PMP and Preferred Deal',
    DEAL_IDS_MIN: 'At least one Deal ID is required',
    PRICE_REQUIRED: 'Price is required for PMP and Preferred Deal',
    PRICE_POSITIVE: 'Price must be greater than 0',
    PRICE_DECIMAL_PLACES: 'Price cannot have more than 2 decimal places',
    EXCHANGE_REQUIRED: 'Exchange is required for PMP and Preferred Deal',
    EXCHANGE_MIN: 'At least one exchange must be selected',
  },
  GENDERS: {
    REQUIRED: 'Please select gender',
    EMPTY: "Gender can't be empty",
  },
};

export const createBaseFieldSchemas = (campaign?: UnifiedCampaign, timeZone?: string) => ({
  name: yup.string().required(MESSAGE.NAME),

  adTypes: yup.array().min(1, MESSAGE.AD_TYPE).required(MESSAGE.AD_TYPE),

  startDate: yup
    .string()
    .test('start-date-past', MESSAGE.START_DATE.PAST, function (value) {
      const { id } = this.parent;
      if (id) {
        return true;
      }
      if (!value) return true;
      const now = timeZone ? DateTimeParser.tz(timeZone) : DateTimeParser();
      // Parse date first, then convert to timezone for Safari compatibility
      const inputDate = timeZone ? DateTimeParser(value).tz(timeZone) : DateTimeParser(value);
      return now.clone().subtract(1, 'minutes').isBefore(inputDate);
    })
    .test('start-date-within-campaign', MESSAGE.START_DATE.CAMPAIGN_RANGE, function (value) {
      if (!campaign || !campaign.startDate || !value) {
        return true; // Skip validation if no campaign context
      }

      const adItemStartDate = timeZone ? DateTimeParser(value).tz(timeZone) : DateTimeParser(value);
      const campaignStartDate = timeZone
        ? DateTimeParser(campaign.startDate).tz(timeZone)
        : DateTimeParser(campaign.startDate);

      // Compare at minute precision to avoid millisecond differences
      if (!adItemStartDate.clone().startOf('minute').isSameOrAfter(campaignStartDate.clone().startOf('minute'))) {
        const campaignStartFormatted = timeZone
          ? DateTimeParser(campaign.startDate).tz(timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
          : DateTimeParser(campaign.startDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);
        const campaignEndFormatted = timeZone
          ? DateTimeParser(campaign.endDate).tz(timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
          : DateTimeParser(campaign.endDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);

        return this.createError({
          message: `Start date must be within the campaign start and end dates (${campaignStartFormatted} - ${campaignEndFormatted})`,
        });
      }

      return true;
    })
    .test('start-date-before-campaign-end', MESSAGE.START_DATE.BEFORE_CAMPAIGN_END, function (value) {
      if (!campaign || !campaign.endDate || !value) {
        return true; // Skip validation if no campaign context
      }

      const adItemStartDate = timeZone ? DateTimeParser(value).tz(timeZone) : DateTimeParser(value);
      const campaignEndDate = timeZone
        ? DateTimeParser(campaign.endDate).tz(timeZone)
        : DateTimeParser(campaign.endDate);

      // Compare at minute precision to avoid millisecond differences
      if (!adItemStartDate.clone().startOf('minute').isBefore(campaignEndDate.clone().startOf('minute'))) {
        const campaignEndFormatted = timeZone
          ? DateTimeParser(campaign.endDate).tz(timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
          : DateTimeParser(campaign.endDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);

        return this.createError({
          message: `Start date must be before the campaign end date (${campaignEndFormatted})`,
        });
      }

      return true;
    })
    .required(MESSAGE.START_DATE.REQUIRED),

  endDate: yup
    .string()
    .test('future-end-date', MESSAGE.END_DATE.FUTURE, function (value) {
      const { id } = this.parent;
      if (id) {
        return true; // Skip validation for existing items being edited
      }
      if (!value) return true;
      const inputDate = timeZone ? DateTimeParser(value).tz(timeZone) : DateTimeParser(value);
      const now = timeZone ? DateTimeParser.tz(timeZone) : DateTimeParser();
      return inputDate.isAfter(now);
    })
    .test('end-date-check', MESSAGE.END_DATE.START_DATE, function (endDate) {
      const { startDate } = this.parent;
      if (!endDate || !startDate) return true;
      const startDateTime = timeZone ? DateTimeParser(startDate).tz(timeZone) : DateTimeParser(startDate);
      const endDateTime = timeZone ? DateTimeParser(endDate).tz(timeZone) : DateTimeParser(endDate);
      return startDateTime.isBefore(endDateTime);
    })
    .test('hour-diff-check', MESSAGE.END_DATE.DURATION, function (endDate) {
      const { startDate } = this.parent;
      if (!endDate || !startDate) return true;
      const endDateTime = timeZone ? DateTimeParser(endDate).tz(timeZone) : DateTimeParser(endDate);
      const startDateTime = timeZone ? DateTimeParser(startDate).tz(timeZone) : DateTimeParser(startDate);
      return endDateTime.diff(startDateTime, 'hour') >= 1;
    })
    .test('end-date-within-campaign', MESSAGE.END_DATE.CAMPAIGN_RANGE, function (value) {
      if (!campaign || !campaign.endDate || !value) {
        return true; // Skip validation if no campaign context
      }

      const adItemEndDate = timeZone ? DateTimeParser(value).tz(timeZone) : DateTimeParser(value);
      const campaignEndDate = timeZone
        ? DateTimeParser(campaign.endDate).tz(timeZone)
        : DateTimeParser(campaign.endDate);

      // End dates are stored 1s before the UI value (see getEndDateInUTC); compare against the displayed minute.
      const campaignEndForCompare = campaignEndDate.clone();
      const isCampaignEOD = campaignEndForCompare.hours() === 23 && campaignEndForCompare.minutes() === 59;
      if (!isCampaignEOD) {
        campaignEndForCompare.add(1, 'second');
      }

      if (!adItemEndDate.clone().startOf('minute').isSameOrBefore(campaignEndForCompare.clone().startOf('minute'))) {
        const campaignStartFormatted = timeZone
          ? DateTimeParser(campaign.startDate).tz(timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
          : DateTimeParser(campaign.startDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);
        const campaignEndFormatted = campaignEndForCompare.format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);

        return this.createError({
          message: `End date must be within the campaign start and end dates (${campaignStartFormatted} - ${campaignEndFormatted})`,
        });
      }

      return true;
    })
    .test('end-date-after-campaign-start', MESSAGE.END_DATE.AFTER_CAMPAIGN_START, function (value) {
      if (!campaign || !campaign.startDate || !value) {
        return true; // Skip validation if no campaign context
      }

      const adItemEndDate = timeZone ? DateTimeParser(value).tz(timeZone) : DateTimeParser(value);
      const campaignStartDate = timeZone
        ? DateTimeParser(campaign.startDate).tz(timeZone)
        : DateTimeParser(campaign.startDate);

      // Compare at minute precision to avoid millisecond differences
      if (!adItemEndDate.clone().startOf('minute').isAfter(campaignStartDate.clone().startOf('minute'))) {
        const campaignStartFormatted = timeZone
          ? DateTimeParser(campaign.startDate).tz(timeZone).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
          : DateTimeParser(campaign.startDate).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM);

        return this.createError({
          message: `End date must be after the campaign start date (${campaignStartFormatted})`,
        });
      }

      return true;
    })
    .required(MESSAGE.END_DATE.REQUIRED),

  bidStrategy: yup.string().required(MESSAGE.BID_STRATEGY),

  budgetPacing: yup.string().required(MESSAGE.BUDGET_PACING),

  goalBid: yup
    .number()
    .required('Value is required')
    .moreThan(0, MESSAGE.GOAL_BID)
    .test('decimal-places', MESSAGE.GOAL_BID_DECIMAL_PLACES, function (value) {
      if (value === null || value === undefined) return true;
      const decimalString = value.toString();
      const decimalPart = decimalString.split('.')[1];
      return !decimalPart || decimalPart.length <= 2;
    }),
  bidStrategyGoalValue: yup
    .number()
    .typeError(MESSAGE.BID_STRATEGY_GOAL_VALUE)
    .required(MESSAGE.BID_STRATEGY_GOAL_VALUE)
    .moreThan(0, MESSAGE.BID_STRATEGY_GOAL_VALUE),
  maxBid: yup
    .number()
    .transform((value, originalValue) => (originalValue === '' ? undefined : value))
    .notRequired()
    .min(0, 'Max bid should not be negative')
    .nullable()
    .test('decimal-places', MESSAGE.MAX_BID_DECIMAL_PLACES, function (value) {
      if (value === null || value === undefined) return true;
      const decimalString = value.toString();
      const decimalPart = decimalString.split('.')[1];
      return !decimalPart || decimalPart.length <= 2;
    }),

  lifetimeBudget: yup
    .number()
    .typeError(MESSAGE.BUDGET.VALID)
    .nullable()
    .required(MESSAGE.BUDGET.REQUIRED)
    .test('positive-lifetime-budget', MESSAGE.BUDGET.POSITIVE, function (value) {
      const { dailyBudget } = this.parent;
      const dailyBudgetNum = Number(dailyBudget);
      const lifetimeBudgetNum = Number(value);

      // Skip validation if daily budget is valid (greater than 0)
      if (!isNaN(dailyBudgetNum) && dailyBudgetNum > 0) return true;

      // Skip validation if lifetime budget is not provided or empty
      if (value === null || value === undefined) return true;

      // Otherwise, validate lifetime budget
      return lifetimeBudgetNum > 0;
    })
    .test('lifetime-greater-than-daily', MESSAGE.BUDGET.LIFETIME_GREATER_THAN_DAILY, function (value) {
      const { dailyBudget } = this.parent;

      // Skip validation if either budget is not provided
      if (value === null || value === undefined || dailyBudget === null || dailyBudget === undefined) {
        return true;
      }

      const lifetimeBudgetNum = Number(value);
      const dailyBudgetNum = Number(dailyBudget);

      // Skip validation if either value is invalid
      if (isNaN(lifetimeBudgetNum) || isNaN(dailyBudgetNum)) {
        return true;
      }

      // Skip validation if daily budget is 0 or negative (will be caught by other validations)
      if (dailyBudgetNum <= 0) {
        return true;
      }

      // Ensure lifetime budget is greater than daily budget
      return lifetimeBudgetNum > dailyBudgetNum;
    })
    .test('decimal-places', MESSAGE.BUDGET.DECIMAL_PLACES, function (value) {
      if (value === null || value === undefined) return true;
      const decimalString = value.toString();
      const decimalPart = decimalString.split('.')[1];
      return !decimalPart || decimalPart.length <= 2;
    })
    .test('lifetime-budget-campaign-check', 'Total Budget Cannot exceed Campaign Budget', function (value) {
      if (!campaign?.totalBudget || value === null || value === undefined) return true;

      const lifetimeBudgetNum = Number(value);
      const campaignTotalBudget = campaign.totalBudget / 100;

      if (lifetimeBudgetNum > campaignTotalBudget) {
        return this.createError({
          message: `Total Budget Cannot exceed Campaign Budget ($${campaignTotalBudget.toFixed(2)})`,
        });
      }

      return true;
    })
    .test('lifetime-greater-than-channel-sum', function (value) {
      const { adAccounts } = this.parent;

      if (!value || !adAccounts?.length) return true;

      const lifetimeBudgetNum = Number(value);

      const totalChannelBudget = adAccounts.reduce((sum: number, acc: any) => {
        // Instagram costs 50
        if (acc.dspCode === ChannelCode.MetaInstagram) {
          return sum + 45;
        }

        if (acc.dspCode === ChannelCode.Tiktok) {
          return sum + 50;
        }

        // All other channels cost 20
        return sum + 20;
      }, 0);

      if (lifetimeBudgetNum < totalChannelBudget) {
        return this.createError({
          message: `A minimum budget of $${totalChannelBudget} is necessary to create this ad item,
          as each DSP in this ad item must allocate at least $20, with $45 minimum for Instagram and $50 for Tiktok.`,
        });
      }

      return true;
    }),
  dailyBudget: yup
    .number()
    .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
    .notRequired()
    .min(0, 'Daily budget should not be negative')
    .nullable()
    .test('valid-daily-budget', MESSAGE.BUDGET.VALID, function (value) {
      if (value === null || value === undefined) return true;
      return !isNaN(Number(value));
    })
    .test('daily-less-than-lifetime', MESSAGE.BUDGET.LIFETIME_GREATER_THAN_DAILY, function (value) {
      const { lifetimeBudget } = this.parent;

      // Skip validation if either budget is not provided
      if (value === null || value === undefined || lifetimeBudget === null || lifetimeBudget === undefined) {
        return true;
      }

      const dailyBudgetNum = Number(value);
      const lifetimeBudgetNum = Number(lifetimeBudget);

      // Skip validation if either value is invalid
      if (isNaN(dailyBudgetNum) || isNaN(lifetimeBudgetNum)) {
        return true;
      }

      // Skip validation if either budget is 0 or negative (will be caught by other validations)
      if (dailyBudgetNum <= 0 || lifetimeBudgetNum <= 0) {
        return true;
      }

      // Ensure daily budget is less than lifetime budget
      return dailyBudgetNum < lifetimeBudgetNum;
    })
    .test('decimal-places', MESSAGE.BUDGET.DECIMAL_PLACES, function (value) {
      if (value === null || value === undefined) return true;
      const decimalString = value.toString();
      const decimalPart = decimalString.split('.')[1];
      return !decimalPart || decimalPart.length <= 2;
    }),

  frequencyCap: yup
    .number()
    .transform((value, originalValue) => (originalValue === '' || originalValue === null ? undefined : value))
    .min(0, MESSAGE.FREQUENCY_CAP)
    .max(90, 'Frequency cap per day should not be more than 90') // 90 because max allowed by Meta
    .notRequired()
    .nullable()
    .test('frequency-cap-dependencies', 'Frequency cap is required', function (value) {
      if (value === null || value === undefined) return true;

      return true;
    })
    .test('frequency-cap-multiplication', 'Per Day frequency cap should not exceed 90', function (_value) {
      return true;
    }),

  // frequencyCapDurationDays: yup
  //   .number()
  //   .transform((value, originalValue) => (originalValue === '' || originalValue === null ? undefined : value))
  //   .notRequired()
  //   .nullable()
  //   .test('frequency-cap-duration-value', 'Frequency cap duration must be 1 day', function (value) {
  //     // If value is provided and not null, it must be exactly 1 (per day)
  //     if (value !== undefined && value !== null && value !== 1) {
  //       return this.createError({
  //         message: 'Frequency cap duration must be 1 day (per day frequency cap)',
  //       });
  //     }
  //     return true;
  //   })
  //   .test('frequency-cap-duration-dependencies', 'Both frequency cap and duration must be provided together', function (value) {
  //     const { frequencyCap } = this.parent;

  //     // If one is provided, the other must also be provided
  //     if (value !== undefined && value !== null) {
  //       if (frequencyCap === undefined || frequencyCap === null) {
  //         return this.createError({
  //           message: 'Frequency cap is required when frequency cap duration is provided',
  //         });
  //       }
  //     }

  //     if (frequencyCap !== undefined && frequencyCap !== null) {
  //       if (value === undefined || value === null) {
  //         return this.createError({
  //           message: 'Frequency cap duration is required when frequency cap is provided',
  //         });
  //       }
  //     }

  //     return true;
  //   }),

  dealType: yup.string().required(MESSAGE.DEAL_TYPE),
  dealDetail: yup
    .object()
    .shape({
      dealIds: yup
        .array()
        .of(yup.string())
        .test('dealIds-required', MESSAGE.DEAL_DETAIL.DEAL_IDS_REQUIRED, function (value) {
          const dealType = (this as any).parent?.parent?.dealType;
          const isPMPOrPreferred = dealType === EnumDealType.Pmp || dealType === EnumDealType.Pd;

          if (isPMPOrPreferred) {
            if (!value || value.length === 0) {
              return this.createError({ message: MESSAGE.DEAL_DETAIL.DEAL_IDS_MIN });
            }
          }

          return true;
        }),
      dealName: yup.string().optional(),
      price: yup
        .number()
        .test('price-required', MESSAGE.DEAL_DETAIL.PRICE_REQUIRED, function (value) {
          const dealType = (this as any).parent?.parent?.dealType;
          const isPMPOrPreferred = dealType === EnumDealType.Pmp || dealType === EnumDealType.Pd;

          if (isPMPOrPreferred) {
            if (value === undefined || value === null) {
              return this.createError({ message: MESSAGE.DEAL_DETAIL.PRICE_REQUIRED });
            }
            if (value <= 0) {
              return this.createError({ message: MESSAGE.DEAL_DETAIL.PRICE_POSITIVE });
            }
          }

          return true;
        })
        .test('price-decimal-places', MESSAGE.DEAL_DETAIL.PRICE_DECIMAL_PLACES, function (value) {
          if (value === null || value === undefined) return true;
          const decimalString = value.toString();
          const decimalPart = decimalString.split('.')[1];
          return !decimalPart || decimalPart.length <= 2;
        }),
      exchange: yup
        .array()
        .of(yup.string())
        .test('exchange-required', MESSAGE.DEAL_DETAIL.EXCHANGE_REQUIRED, function (value) {
          const dealType = (this as any).parent?.parent?.dealType;
          const isPMPOrPreferred = dealType === EnumDealType.Pmp || dealType === EnumDealType.Pd;

          if (isPMPOrPreferred) {
            if (!value || value.length === 0) {
              return this.createError({ message: MESSAGE.DEAL_DETAIL.EXCHANGE_MIN });
            }
          }

          return true;
        }),
    })
    .test('dealDetail-required', MESSAGE.DEAL_DETAIL.REQUIRED, function (value) {
      const dealType = (this as any).parent?.dealType;
      const isPMPOrPreferred = dealType === EnumDealType.Pmp || dealType === EnumDealType.Pd;

      if (isPMPOrPreferred) {
        if (!value || typeof value !== 'object') {
          return this.createError({ message: MESSAGE.DEAL_DETAIL.REQUIRED });
        }
      }

      return true;
    }),

  adAccounts: yup.array().min(1, 'Please select at least one channel'),

  minAge: yup
    .number()
    .nullable()
    .notRequired()
    .test('min-less-than-max', 'Min age must be less than max age', function (value) {
      const { maxAge } = this.parent;
      if (value && maxAge) {
        return value < maxAge;
      }
      return true;
    }),

  maxAge: yup
    .number()
    .optional()
    .nullable()
    .test('max-greater-than-min', 'Max age must be greater than min age', function (value) {
      const { minAge } = this.parent;
      if (value && minAge) {
        return value > minAge;
      }
      return true;
    }),

  // platforms: yup.string().optional().nullable(),
  devices: yup
    .mixed()
    // .test('devices-validation', MESSAGE.DEVICES.EMPTY, function (value) {
    //   if (Array.isArray(value) && value.length === 0) {
    //     return this.createError({ message: MESSAGE.DEVICES.EMPTY });
    //   }
    //   return true;
    // })
    .optional()
    .nullable(),

  geographies: yup
    .array()
    .of(
      yup.object().shape({
        country: yup.string().optional(),
        state: yup.string().nullable().optional(),
        city: yup.string().nullable().optional(),
        rangeInKms: yup.number().nullable().optional(),
      }),
    )
    .optional(),

  genders: yup
    .mixed()
    // .test('genders-validation', MESSAGE.GENDERS.EMPTY, function (value) {
    //   if (Array.isArray(value) && value.length === 0) {
    //     return this.createError({ message: MESSAGE.GENDERS.EMPTY });
    //   }
    //   return true;
    // })
    .optional()
    .nullable(),
  interests: yup.array().of(yup.string()).optional(),
  languages: yup.array().of(yup.string()).optional(),

  inventory: yup
    .object()
    .shape({
      placements: yup
        .array()
        .of(
          yup.object().shape({
            adSlotId: yup.string().required(),
            placementId: yup.string().required(),
            placementName: yup.string().required(),
            // placementGroupName: yup.string().required(),
            // platformName: yup.string().required(),
            adTypeName: yup.string().optional(),
            channelName: yup.string().required(),
          }),
        )
        .required('Placements are required')
        .min(1, 'Please select at least one placement'),
      sellerTypes: yup.string().required(),
      sourceDomains: yup.array().of(yup.string()).optional(),
      sourceApps: yup.array().of(yup.string()).optional(),
      adPositions: yup.array().of(yup.string()).optional(),
    })
    .required('Inventory is required'),

  categories: yup.array().of(yup.string()).optional(),
  blockedApps: yup.array().of(yup.string()).optional(),
  blockedCategories: yup.array().of(yup.string()).optional(),
  // blockedPublishers: yup.array().of(yup.string()).optional(),
  blockedDomains: yup.array().of(yup.string()).optional(),
});

// Keep original baseFieldSchemas for backward compatibility (without campaign validation)
export const baseFieldSchemas = createBaseFieldSchemas();

// Create step validation schemas that accept campaign as parameter
export const createStepValidationSchemas = (campaign?: UnifiedCampaign, timeZone?: string) => {
  const baseSchemas = createBaseFieldSchemas(campaign, timeZone);

  return {
    details: yup.object().shape({
      name: baseSchemas.name,
      adTypes: baseSchemas.adTypes,
      startDate: baseSchemas.startDate,
      endDate: baseSchemas.endDate,
      dealType: baseSchemas.dealType,
      dealDetail: baseSchemas.dealDetail,
      adAccounts: baseSchemas.adAccounts,
      frequencyCap: baseSchemas.frequencyCap,
      // frequencyCapDurationDays: baseSchemas.frequencyCapDurationDays,
    }),

    budget: yup.object().shape({
      bidStrategy: baseSchemas.bidStrategy,
      budgetPacing: baseSchemas.budgetPacing,
      goalBid: baseSchemas.goalBid,
      bidStrategyGoalValue: baseSchemas.bidStrategyGoalValue,
      maxBid: baseSchemas.maxBid,
      dailyBudget: baseSchemas.dailyBudget,
      lifetimeBudget: baseSchemas.lifetimeBudget,
    }),

    targeting: yup.object().shape({
      // platforms: baseSchemas.platforms,
      devices: baseSchemas.devices,
      geographies: baseSchemas.geographies,
      minAge: baseSchemas.minAge,
      maxAge: baseSchemas.maxAge,
      genders: baseSchemas.genders,
      interests: baseSchemas.interests,
      languages: baseSchemas.languages,
    }),

    placement: yup.object().shape({
      inventory: baseSchemas.inventory,
      categories: baseSchemas.categories,
      blockedApps: baseSchemas.blockedApps,
      blockedCategories: baseSchemas.blockedCategories,
      // blockedPublishers: baseSchemas.blockedPublishers,
      blockedDomains: baseSchemas.blockedDomains,
    }),
  };
};

// Keep original stepValidationSchemas for backward compatibility
export const stepValidationSchemas = createStepValidationSchemas();

// Main unified schema that now properly uses the campaign parameter
export const unifiedAdItemFormSchema = (campaign?: UnifiedCampaign, timeZone?: string) => {
  const baseSchemas = createBaseFieldSchemas(campaign, timeZone);

  return yup
    .object()
    .shape({
      // Required fields
      name: baseSchemas.name,
      campaignId: yup.string().required(MESSAGE.CAMPAIGN_ID),

      // All other fields reference the campaign-aware base schemas
      startDate: baseSchemas.startDate,
      endDate: baseSchemas.endDate,
      lifetimeBudget: baseSchemas.lifetimeBudget,
      dailyBudget: baseSchemas.dailyBudget,
      adTypes: baseSchemas.adTypes,
      bidStrategy: yup.string(),
      currency: yup.string(),
      budgetPacing: yup.string(),
      goalBid: baseSchemas.goalBid,
      bidStrategyGoalValue: baseSchemas.bidStrategyGoalValue,
      maxBid: baseSchemas.maxBid,
      frequencyCap: baseSchemas.frequencyCap,
      // frequencyCapDurationDays: baseSchemas.frequencyCapDurationDays,
      minAge: baseSchemas.minAge,
      maxAge: baseSchemas.maxAge,
      adAccounts: baseSchemas.adAccounts,
      blockedApps: baseSchemas.blockedApps,
      blockedCategories: baseSchemas.blockedCategories,
      // blockedPublishers: baseSchemas.blockedPublishers,
      blockedDomains: baseSchemas.blockedDomains,
      categories: baseSchemas.categories,
      devices: baseSchemas.devices,
      genders: baseSchemas.genders,
      geographies: baseSchemas.geographies,
      interests: baseSchemas.interests,
      languages: baseSchemas.languages,

      context: yup.object(),
      dealType: baseSchemas.dealType,
      dealDetail: baseSchemas.dealDetail,
      inventory: baseSchemas.inventory,
      respectsUsPrivacyOptout: yup.boolean(),
    })
    .test('one-budget-type-required', MESSAGE.BUDGET.ONE_REQUIRED, function (values) {
      const lifetimeBudgetNum = Number(values?.lifetimeBudget);
      const dailyBudgetNum = Number(values?.dailyBudget);
      const hasValidLifetimeBudget = !isNaN(lifetimeBudgetNum) && lifetimeBudgetNum > 0;
      const hasValidDailyBudget = !isNaN(dailyBudgetNum) && dailyBudgetNum > 0;

      return hasValidLifetimeBudget || hasValidDailyBudget;
    });
};
