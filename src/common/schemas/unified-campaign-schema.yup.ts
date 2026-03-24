import * as yup from 'yup';
import DateTimeParser from '@/lib/date-time-parser';

export const MESSAGE = {
  OBJECTIVE: 'Objective is required',
  BUDGET: {
    VALID: 'Budget must be a valid number',
    POSITIVE: 'Budget must be greater than 0',
    REQUIRED: 'Budget is required',
    DECIMAL_PLACES: 'Budget amount cannot have more than 2 decimal places',
  },
  START_DATE: { PAST: 'Start Date can not be in the past', REQUIRED: 'Start date is required' },
  END_DATE: {
    FUTURE: 'End date time need to be greater than current date time',
    START_DATE: 'End date time must be after start date',
    DURATION: 'Ad Item duration must be at least 1 hour',
    REQUIRED: 'End date is required and should be greater than start date',
  },
};

export const unifiedCampaignSchema = yup.object().shape({
  name: yup
    .string()
    .max(300, 'Campaign name can not exceed more than 300 characters')
    .required('Campaign name is required'),
  brandId: yup.string().required('Advertiser is required'),
  objective: yup.string().required(MESSAGE.OBJECTIVE),
  isOptimize: yup.boolean().required('Optimize is required'),
  managers: yup.array(),
  totalBudget: yup
    .number()
    .typeError(MESSAGE.BUDGET.VALID)
    .min(0, 'Budget must be greater than or equal to 0')
    .test('decimal-places', MESSAGE.BUDGET.DECIMAL_PLACES, function (value) {
      if (value === null || value === undefined) return true;
      const decimalString = value.toString();
      const decimalPart = decimalString.split('.')[1];
      return !decimalPart || decimalPart.length <= 2;
    })
    .nullable(),
  startDate: yup
    .string()
    .test('start-date-past', MESSAGE.START_DATE.PAST, function (value) {
      const { id } = this.parent;
      if (id || !value) {
        return true;
      }
      return DateTimeParser().subtract(1, 'minutes').isBefore(DateTimeParser(value));
    })
    .test('required-with-end-date', 'Start date is required when end date is provided', function (startDate) {
      const { endDate } = this.parent;
      if (endDate && !startDate) return false;
      return true;
    }),
  endDate: yup
    .string()
    .test('required-with-start-date', 'End date is required when start date is provided', function (endDate) {
      const { startDate } = this.parent;
      if (startDate && !endDate) return false;
      return true;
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

export const unifiedCampaignEditSchema = yup.object().shape({
  name: yup
    .string()
    .max(300, 'Campaign name can not exceed more than 300 characters')
    .required('Campaign name is required'),
  brandId: yup.string().required('Advertiser is required'),
  objective: yup.string().required(MESSAGE.OBJECTIVE),
  isOptimize: yup.boolean().required('Optimize is required'),
  managers: yup.array(),
  totalBudget: yup
    .number()
    .typeError(MESSAGE.BUDGET.VALID)
    .min(0, 'Budget must be greater than or equal to 0')
    .test('decimal-places', MESSAGE.BUDGET.DECIMAL_PLACES, function (value) {
      if (value === null || value === undefined) return true;
      const decimalString = value.toString();
      const decimalPart = decimalString.split('.')[1];
      return !decimalPart || decimalPart.length <= 2;
    })
    .nullable(),
  startDate: yup
    .string()
    .test('required-with-end-date', 'Start date is required when end date is provided', function (startDate) {
      const { endDate } = this.parent;
      if (endDate && !startDate) return false;
      return true;
    }),
  endDate: yup
    .string()
    .test('required-with-start-date', 'End date is required when start date is provided', function (endDate) {
      const { startDate } = this.parent;
      if (startDate && !endDate) return false;
      return true;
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
