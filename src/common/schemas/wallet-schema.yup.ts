import * as yup from 'yup';
import { WalletKind, WalletPaymentMethod, WalletType } from 'types';
import { ManageFundTypes } from '@/services/wallet/interfaces/wallet.interfaces';
import DateTimeParser from '@/lib/date-time-parser';
import { CHARACTER_LIMIT } from '../constants';

const CONTRACT_NO_REGEX = /^[a-zA-Z0-9]+[a-zA-Z0-9._-]*[a-zA-Z0-9]+$/;

const getChannelAllocatedBudgetTotal = (channelConfig?: Array<{ enabled?: boolean; budget?: string }>) =>
  (channelConfig ?? []).reduce((sum, item) => {
    if (!item.enabled) {
      return sum;
    }

    const budget = Number(item.budget) || 0;
    return budget > 0 ? sum + budget : sum;
  }, 0);

const getWalletFundForChannelAllocation = (parent: { amount?: string | number; totalAmount?: number }) =>
  Number(parent.amount) || Number(parent.totalAmount) || 0;

const validateChannelAllocation = (
  channelConfig: Array<{ enabled?: boolean; budget?: string }> | undefined,
  walletAmount: number,
) => {
  const allocatedTotal = getChannelAllocatedBudgetTotal(channelConfig);

  if (allocatedTotal <= 0 || walletAmount >= allocatedTotal) {
    return true;
  }

  return 'Channel allocations exceed your wallet balance. Please add funds to continue.';
};

export const addWalletSchema = yup.object().shape({
  name: yup.string().max(256, `Wallet name ${CHARACTER_LIMIT.inputMax}`).required('Wallet name is required'),
  advertiserId: yup
    .array()
    .nullable()
    .when('type', {
      is: WalletType.AdvertiserSpecific,
      then: schema => schema.min(1, 'Advertiser is required'),
    }),
  amount: yup
    .number()
    .transform((value, originalValue) => {
      if (typeof originalValue === 'string') {
        const sanitized = originalValue.replace(/,/g, '');
        return sanitized === '' ? undefined : Number(sanitized);
      }
      return value;
    })
    .when('isAddFundToWallet', {
      is: true,
      then: schema =>
        schema
          .lessThan(10000000, 'You cannot exceed $9,999,999')
          .test('max-decimals', 'Amount can have at most 2 decimal places', function (value) {
            if (value == null) return true;
            return /^\d+(\.\d{1,2})?$/.test(String((this as any).originalValue ?? value));
          })
          .test('channel-allocation-check', function (value) {
            const walletAmount = Number(value ?? this.parent.amount) || Number(this.parent.totalAmount) || 0;
            const errorMessage = validateChannelAllocation(this.parent.channelConfig, walletAmount);

            if (errorMessage === true) {
              return true;
            }

            return this.createError({ message: errorMessage });
          })
          .when('paymentMethod', {
            is: WalletPaymentMethod.CreditCard,
            then: schema => schema.min(5, 'Minimum $5 is required').required('Total fund is required'),
            otherwise: schema =>
              schema.when('paymentMethod', {
                is: WalletPaymentMethod.Contract,
                then: schema => schema.required('Total fund is required'),
              }),
          }),
    }),
  paymentMethod: yup.string().when('isAddFundToWallet', {
    is: true,
    then: schema => schema.required('Please select payment method'),
  }),
  fileUrl: yup.string().when('paymentMethod', {
    is: WalletPaymentMethod.Contract,
    then: schema => schema.required('Please upload legal contract file'),
  }),
  ioContractNumber: yup
    .string()
    .max(30, 'Contract Number must be at most 30 characters')
    .when('paymentMethod', {
      is: WalletPaymentMethod.Contract,
      then: schema =>
        schema
          .required('Please enter contract number')
          .matches(CONTRACT_NO_REGEX, 'Please enter a valid contract number'),
    }),
  userGroupIdList: yup.array().when(['allowAllUserGroups', 'kind'], {
    is: (allowAllUserGroups: boolean, kind: string) => !allowAllUserGroups && kind !== WalletKind.Offsite,
    then: schema => schema.required().min(1, 'Team/user is required').required(),
  }),
  startDate: yup.string().when('isScheduled', {
    is: true,
    then: schema => schema.required('Please select start date'),
  }),
  endDate: yup.string().when('isScheduled', {
    is: true,
    then: schema =>
      schema
        .test('end-date-check', 'End date time must be after start date', function (endDate) {
          const { startDate } = this.parent;
          return DateTimeParser(startDate).isBefore(endDate);
        })
        .required('Please select end date'),
  }),
  parentCompanyId: yup
    .array()
    .nullable()
    .when('type', {
      is: WalletType.ParentLevel,
      then: schema => schema.required().min(1, 'Select Parent company to get advertiser list'),
    }),
  parentLevelAdvertiserIds: yup
    .array()
    .nullable()
    .when('type', {
      is: WalletType.ParentLevel,
      then: schema => schema.min(1, 'Please select advertisers').required(),
    }),
  channelConfig: yup.array().when('kind', {
    is: WalletKind.Offsite,
    then: schema =>
      schema.test('channel-allocation-check', function (channelConfig) {
        const errorMessage = validateChannelAllocation(channelConfig, getWalletFundForChannelAllocation(this.parent));

        if (errorMessage === true) {
          return true;
        }

        return this.createError({ message: errorMessage });
      }),
  }),
});

export const manageFundSchema = yup.object().shape({
  actionType: yup.string().required('Please select action type'),
  amount: yup
    .number()
    .transform((value, originalValue) => {
      if (typeof originalValue === 'string') {
        const sanitized = originalValue.replace(/,/g, '');
        return sanitized === '' ? undefined : Number(sanitized);
      }
      return value;
    })
    .lessThan(10000000, 'You cannot exceed $9,999,999')
    .test('max-decimals', 'Amount can have at most 2 decimal places', function (value) {
      if (this.parent.actionType === ManageFundTypes.TRANSFER) return true;
      if (value == null) return true;
      return /^\d+(\.\d{1,2})?$/.test(String((this as any).originalValue ?? value));
    })
    .when('actionType', {
      is: ManageFundTypes.TRANSFER,
      then: schema =>
        schema
          .moreThan(0, 'Amount is required')
          .test('amount-check', 'Amount cannot exceed available balance', function (value) {
            const { activeWallet } = this.parent;
            return !value || value <= activeWallet?.currentBalance;
          }),
    })
    .when('paymentMethod', {
      is: WalletPaymentMethod.CreditCard,
      then: schema => schema.min(5, 'Minimum $5 is required').required('Please enter amount'),
    })
    .when(['paymentMethod', 'activeWallet'], {
      is: (paymentMethod: string, activeWallet?: { kind?: string }) =>
        paymentMethod === WalletPaymentMethod.Contract && activeWallet?.kind === WalletKind.Offsite,
      then: schema => schema.moreThan(0, 'Please enter amount').required('Please enter amount'),
    }),
  walletId: yup.string().when('actionType', {
    is: ManageFundTypes.TRANSFER,
    then: yup.string().required('Target wallet is required'),
    otherwise: yup.string(),
  }),
  paymentMethod: yup.string().when('actionType', {
    is: ManageFundTypes.ADD,
    then: schema => schema.required('Please select payment method'),
  }),
  fileUrl: yup.string().when('paymentMethod', {
    is: WalletPaymentMethod.Contract,
    then: schema => schema.required('Please upload legal contract file'),
  }),
  ioContractNumber: yup.string().when('paymentMethod', {
    is: WalletPaymentMethod.Contract,
    then: schema =>
      schema
        .required('Please enter contract number')
        .matches(CONTRACT_NO_REGEX, 'please enter a valid contract number')
        .max(20, 'Contract Number must be at most 20 characters'),
  }),
});
