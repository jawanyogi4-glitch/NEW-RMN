import * as yup from 'yup';

const ERROR_MESSAGES = {
  NAME: 'Advertiser Name is required',
  NAME_MAX_LENGTH: 'Advertiser name cannot exceed 256 characters',
  CUSTOM_ID_MAX_LENGTH: 'Custom ID cannot exceed 10 characters',
  TYPE: 'Please select at least one category',
  REVENUE_SHARE: {
    INVALID: 'Please enter a valid share percentage',
    NON_NEGATIVE: 'Revenue share % cannot be negative',
    MIN_VALUE: 'Revenue share should be greater than 0',
    MAX: 'Revenue share % can not be more than 100',
    REQUIRED: 'Revenue share % is required',
  },
};

const PARENT_ERROR_MESSAGE = {
  NAME: {
    LENGTH: 'Name cannot be more than 20 characters.',
    REQUIRED: 'Parent Company name is required',
  },
  CUSTOM_ID: {
    LENGTH: 'Custom ID cannot be more than 10 characters.',
    REQUIRED: 'Custom ID is required',
  },
};

export const addAdvertiserSchema = yup.object().shape({
  name: yup.string().max(256, ERROR_MESSAGES.NAME_MAX_LENGTH).required(ERROR_MESSAGES.NAME),
  optional_id: yup.string().max(30, ERROR_MESSAGES.CUSTOM_ID_MAX_LENGTH).optional(),
  type: yup.array().min(1, ERROR_MESSAGES.TYPE).required(ERROR_MESSAGES.TYPE),
  publisherSharePerc: yup
    .number()
    .nullable()
    .typeError(ERROR_MESSAGES.REVENUE_SHARE.INVALID)
    .when('isRevenueSharingEnabled', {
      is: true,
      then: schema =>
        schema
          .nullable(false)
          .min(0, ERROR_MESSAGES.REVENUE_SHARE.MIN_VALUE)
          .max(100, ERROR_MESSAGES.REVENUE_SHARE.MAX)
          .test('Numeric Only', ERROR_MESSAGES.REVENUE_SHARE.INVALID, value => !Number.isNaN(value))
          .test('not-negative-zero', ERROR_MESSAGES.REVENUE_SHARE.NON_NEGATIVE, value => !Object.is(value, -0))
          .test('max-decimal-places', 'Revenue share can have maximum 3 decimal places', value => {
            if (value === null || value === undefined) return true;
            const strValue = value.toString();
            const decimalIndex = strValue.indexOf('.');
            if (decimalIndex !== -1) {
              const decimals = strValue.substring(decimalIndex + 1);
              return decimals.length <= 3;
            }
            return true;
          })
          .required(ERROR_MESSAGES.REVENUE_SHARE.REQUIRED),
    }),
});

export const addParentCompanySchema = yup.object().shape({
  name: yup.string().max(20, PARENT_ERROR_MESSAGE.NAME.LENGTH).required(PARENT_ERROR_MESSAGE.NAME.REQUIRED),
  customId: yup
    .string()
    .max(10, PARENT_ERROR_MESSAGE.CUSTOM_ID.LENGTH)
    .when('customize', {
      is: true,
      then: schema => schema.required(PARENT_ERROR_MESSAGE.CUSTOM_ID.REQUIRED),
    }),
  customise: yup.boolean(),
});
