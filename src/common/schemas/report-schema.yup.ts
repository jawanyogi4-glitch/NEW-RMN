import { ReportType } from 'types';
import * as yup from 'yup';

const BASE_MESSAGE = 'Please select at least one';

const ERROR_MESSAGES = {
  NAME: 'Report name is required',
  METRIC: `${BASE_MESSAGE} metric`,
  CAMPAIGN: `${BASE_MESSAGE} campaign`,
  AD_ITEM: `${BASE_MESSAGE} ad item`,
  CREATIVE: `${BASE_MESSAGE} creative`,
  WALLET: `${BASE_MESSAGE} wallet`,
  ADVERTISER: `${BASE_MESSAGE} advertiser`,
  AD_SLOT: `${BASE_MESSAGE} ad slot`,
  AD_TYPE: `${BASE_MESSAGE} ad size`,
  PAGE_TYPE: `${BASE_MESSAGE} page type`,
  PLATFORM: `${BASE_MESSAGE} platform`,
  CHANNEL: `${BASE_MESSAGE} channel`,
  RECIPIENT: 'At least one recipient is required',
};

const campaignReportSchema = yup.object().shape({
  metrics: yup.array().min(1, ERROR_MESSAGES.METRIC).required(ERROR_MESSAGES.METRIC),
  coverAllCampaign: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageCampaignIds: yup
    .array()
    .nullable()
    .when('coverAllCampaign', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.CAMPAIGN).required(ERROR_MESSAGES.CAMPAIGN),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

const adItemReportSchema = yup.object().shape({
  metrics: yup.array().min(1, ERROR_MESSAGES.METRIC).required(ERROR_MESSAGES.METRIC),
  coverAllAdItem: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageAdItemIds: yup
    .array()
    .nullable()
    .when('coverAllAdItem', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.AD_ITEM).required(ERROR_MESSAGES.AD_ITEM),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

const creativeReportSchema = yup.object().shape({
  metrics: yup.array().min(1, ERROR_MESSAGES.METRIC).required(ERROR_MESSAGES.METRIC),
  coverAllCreative: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageCreativeIds: yup
    .array()
    .nullable()
    .when('coverAllCreative', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.CREATIVE).required(ERROR_MESSAGES.CREATIVE),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

const walletReportSchema = yup.object().shape({
  coverAllWallet: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageWalletIds: yup
    .array()
    .nullable()
    .when('coverAllWallet', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.WALLET).required(ERROR_MESSAGES.WALLET),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

const inventoryReportSchema = yup.object().shape({
  metrics: yup.array().min(1, ERROR_MESSAGES.METRIC).required(ERROR_MESSAGES.METRIC),
  coverAllInventory: yup.boolean().nullable(),
  coverageAdSlotIds: yup
    .array()
    .nullable()
    .when('coverAllInventory', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.AD_SLOT).required(ERROR_MESSAGES.AD_SLOT),
    }),
  coverageAdTypes: yup
    .array()
    .nullable()
    .when('coverAllInventory', {
      is: true,
      then: schema => schema.min(1, ERROR_MESSAGES.AD_TYPE).required(ERROR_MESSAGES.AD_TYPE),
    }),
  coveragePageTypes: yup
    .array()
    .nullable()
    .when('coverAllInventory', {
      is: true,
      then: schema => schema.min(1, ERROR_MESSAGES.PAGE_TYPE).required(ERROR_MESSAGES.PAGE_TYPE),
    }),
  coveragePlatformIds: yup
    .array()
    .nullable()
    .when('coverAllInventory', {
      is: true,
      then: schema => schema.min(1, ERROR_MESSAGES.PLATFORM).required(ERROR_MESSAGES.PLATFORM),
    }),
});

const financialReportSchema = yup.object().shape({
  coverAllCampaign: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageCampaignIds: yup
    .array()
    .nullable()
    .when('coverAllCampaign', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.CAMPAIGN).required(ERROR_MESSAGES.CAMPAIGN),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

const channelLevelAdItemReportSchema = yup.object().shape({
  coverAllCampaign: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageChannels: yup.array().min(1, ERROR_MESSAGES.CHANNEL).required(ERROR_MESSAGES.CHANNEL),
  coverageCampaignIds: yup
    .array()
    .nullable()
    .when('coverAllCampaign', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.CAMPAIGN).required(ERROR_MESSAGES.CAMPAIGN),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

const unifiedCampaignReportSchema = yup.object().shape({
  coverAllCampaign: yup.boolean().nullable(),
  coverAllAdvertiser: yup.boolean().nullable(),
  coverageCampaignIds: yup
    .array()
    .nullable()
    .when('coverAllCampaign', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.CAMPAIGN).required(ERROR_MESSAGES.CAMPAIGN),
    }),
  coverageAdvertiserIds: yup
    .array()
    .nullable()
    .when('coverAllAdvertiser', {
      is: false,
      then: schema => schema.min(1, ERROR_MESSAGES.ADVERTISER).required(ERROR_MESSAGES.ADVERTISER),
    }),
});

export const addReportingSchema = yup.object().shape({
  name: yup.string().max(256, 'Report name can not exceed 256 characters.').required(ERROR_MESSAGES.NAME),
  [ReportType.Campaign]: yup.object().when('type', {
    is: ReportType.Campaign,
    then: campaignReportSchema,
  }),
  [ReportType.AdItem]: yup.object().when('type', {
    is: ReportType.AdItem,
    then: adItemReportSchema,
  }),
  [ReportType.Creative]: yup.object().when('type', {
    is: ReportType.Creative,
    then: creativeReportSchema,
  }),
  [ReportType.Wallet]: yup.object().when('type', {
    is: ReportType.Wallet,
    then: walletReportSchema,
  }),
  [ReportType.Financial]: yup.object().when('type', {
    is: ReportType.Financial,
    then: financialReportSchema,
  }),
  [ReportType.Inventory]: yup.object().when('type', {
    is: ReportType.Inventory,
    then: inventoryReportSchema,
  }),
  [ReportType.InventoryKeywordCategory]: yup.object().when('type', {
    is: ReportType.InventoryKeywordCategory,
    then: inventoryReportSchema,
  }),
  [ReportType.ShareOfVoice]: yup.object().when('type', {
    is: ReportType.ShareOfVoice,
    then: adItemReportSchema,
  }),
  [ReportType.ChannelLevelAdItem]: yup.object().when('type', {
    is: ReportType.ChannelLevelAdItem,
    then: channelLevelAdItemReportSchema,
  }),
  [ReportType.UnifiedCampaign]: yup.object().when('type', {
    is: ReportType.UnifiedCampaign,
    then: unifiedCampaignReportSchema,
  }),
  email: yup.object().shape({
    allowEmailReport: yup.boolean().nullable(),
    recipients: yup
      .array()
      .nullable()
      .when('allowEmailReport', {
        is: true,
        then: schema => schema.min(1, ERROR_MESSAGES.RECIPIENT).required(ERROR_MESSAGES.RECIPIENT),
      }),
  }),
});
