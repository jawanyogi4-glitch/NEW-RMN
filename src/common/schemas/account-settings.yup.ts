import { Currency } from 'types';
import * as yup from 'yup';

const autoApproveFieldsCreativeSchema = yup.object().shape({
  adSize: yup.boolean(),
  alternateText: yup.boolean(),
  clickThroughUrl: yup.boolean(),
  clickUrl: yup.boolean(),
  contentUrl: yup.boolean(),
  conversionUrl: yup.boolean(),
  duration: yup.boolean(),
  endDate: yup.boolean(),
  htmlContent: yup.boolean(),
  impressionUrl: yup.boolean(),
  muted: yup.boolean(),
  name: yup.boolean(),
  productId: yup.boolean(),
  productIdList: yup.boolean(),
  showProducts: yup.boolean(),
  sizeType: yup.boolean(),
  skipAllowed: yup.boolean(),
  skipTime: yup.boolean(),
  startDate: yup.boolean(),
  subtitleUrl: yup.boolean(),
  templateContent: yup.boolean(),
  templateId: yup.boolean(),
  variable: yup.boolean(),
});

const autoApproveFieldsAdItemSchema = yup.object().shape({
  adSize: yup.boolean(),
  adSlotIds: yup.boolean(),
  bidType: yup.boolean(),
  budgetType: yup.boolean(),
  cohortList: yup.boolean(),
  currentBidAmount: yup.boolean(),
  customId: yup.boolean(),
  demographics: yup.boolean(),
  endDate: yup.boolean(),
  excludedKeywords: yup.boolean(),
  freqCapPerUser: yup.boolean(),
  goalTarget: yup.boolean(),
  goalType: yup.boolean(),
  isConquest: yup.boolean(),
  isFreqCapEnabled: yup.boolean(),
  keyValues: yup.boolean(),
  keywordType: yup.boolean(),
  keywords: yup.boolean(),
  maxBidAmount: yup.boolean(),
  name: yup.boolean(),
  pacingWeight: yup.boolean(),
  pageCategories: yup.boolean(),
  pageType: yup.boolean(),
  perDayBudget: yup.boolean(),
  placementIds: yup.boolean(),
  platformIds: yup.boolean(),
  priority: yup.boolean(),
  startDate: yup.boolean(),
  totalBudget: yup.boolean(),
  walletId: yup.boolean(),
});

export const globalSettingValidationSchema = yup.object().shape({
  timeZoneName: yup.string().typeError('Please select a valid timezone').required('Timezone is required'),
  currency: yup
    .string()
    .typeError('Please select a valid currency')
    .oneOf(Object.values(Currency), 'Please select a valid currency')
    .required('Currency is required'),

  approveWalletRequest: yup.boolean().typeError('Invalid wallet request approval status'),
  approveChangeRequest: yup.boolean().typeError('Invalid change request approval status'),
  autoApproveFields: yup.object().shape({
    adItem: autoApproveFieldsAdItemSchema,
    creative: autoApproveFieldsCreativeSchema,
  }),
});

export const brandingSettingValidationSchema = yup.object().shape({
  logoUrl: yup.string(),
  primaryColor: yup.string(),
  secondaryColor: yup.string(),
});

export const addPageCategorySchema = yup.object().shape({
  name: yup.string().nullable().required('Please select Page type'),
  platformId: yup.string().min(1, 'Please select at least (1) platform.').required('Please select platform'),
});
