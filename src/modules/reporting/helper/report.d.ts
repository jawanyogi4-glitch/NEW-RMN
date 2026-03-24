import {
  AdItem,
  AdSlot,
  Advertiser,
  Campaign,
  CampaignType,
  Creative,
  OffsiteSeatInput,
  ParentCompany,
  Platform,
  ReportScheduleFreq,
  ReportScheduleTime,
  ReportType,
  UnifiedAdItemProjection,
  UnifiedCampaign,
  UnifiedCreativeProjection,
  UserAdvanced,
  Wallet,
} from 'types';
import { DateTimeType } from '@/lib/date-time-parser';

export type ParentCompanyWithId = ParentCompany & { id: number };
export type AdvertiserWithId = Advertiser & { id: string };

export type TReportForm = {
  name: string;
  type: ReportType;
  campaignType?: CampaignType;
  schedule: {
    allowCreateSchedule: boolean;
    allowNoEndDate: boolean;
    reportPeriodEnd: DateTimeType;
    scheduleFrequency: ReportScheduleFreq;
    reportPeriodStart: DateTimeType;
    scheduleTime: ReportScheduleTime;
    scheduleEndDate?: DateTimeType | null;
  };
  [ReportType.Campaign]: {
    metrics: string[];
    coverAllCampaign: boolean;
    coverageCampaignIds: Campaign[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.AdItem]: {
    metrics: string[];
    coverAllAdItem: boolean;
    coverageAdItemIds: AdItem[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.Creative]: {
    metrics: string[];
    coverageCreativeIds: Creative[];
    coverAllCreative: boolean;
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.Wallet]: {
    coverAllWallet: boolean;
    coverageWalletIds: Wallet[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.Financial]: {
    groupedFinancial: boolean;
    coverAllCampaign: boolean;
    coverageCampaignIds: Campaign[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.Inventory]: {
    metrics: string[];
    coverAllInventory: boolean;
    coverAllPlatform: boolean | null;
    coverageAdTypes: string[] | null;
    coveragePageTypes: string[] | null;
    coveragePlatformIds: Platform[] | null;
    coverageAdSlotIds: AdSlot[] | null;
  };
  [ReportType.InventoryKeywordCategory]: {
    metrics: string[];
    coverAllInventory: boolean;
    coverAllPlatform: boolean | null;
    coverageAdTypes: string[] | null;
    coveragePageTypes: string[] | null;
    coveragePlatformIds: Platform[] | null;
    coverageAdSlotIds: AdSlot[] | null;
    groupedInventoryKeywordCategory?: boolean;
  };
  [ReportType.YieldGroup]: {
    coverAllYieldGroup: boolean;
    coverageYieldGroupIds: YieldGroup[];
    metrics: string[];
    coverageAdTypes: string[] | null;
  };
  [ReportType.YieldAdTagKeywordCategory]: {
    coverAllYieldGroup: boolean;
    coverageYieldGroupIds: YieldAdTagKeywordCategory[];
  };
  [ReportType.SupplySidePlatformProvider]: {
    metrics: string[];
    coverAllSSP: boolean;
    coverageSSPIds: SupplySidePlatformResponse[];
    coverageAdTypes: string[] | null;
  };

  [ReportType.ShareOfVoice]: {
    metrics: string[];
    coverAllAdItem: boolean;
    coverageAdItemIds: AdItem[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
    groupedShareOfVoice?: boolean;
  };
  [ReportType.ChannelLevelAdItem]: {
    metrics: string[];
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
    coverAllChannel?: boolean;
    coverageChannels?: string[];
    seats: Array<OffsiteSeatInput>;
  };
  [ReportType.UnifiedCampaign]: {
    metrics: string[];
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.UnifiedAdItem]: {
    metrics: string[];
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdItem: boolean;
    coverageAdItemIds: UnifiedAdItemProjection[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.UnifiedCreative]: {
    metrics: string[];
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdItem: boolean;
    coverageAdItemIds: UnifiedAdItemProjection[];
    coverAllCreative: boolean;
    coverageCreativeIds: UnifiedCreativeProjection[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.CarterCampaignLevel]: {
    metrics: string[];
    coverAllChannel?: boolean;
    coverageChannels?: string[];
    seats: Array<OffsiteSeatInput>;
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.CarterAdItemLevel]: {
    metrics: string[];
    coverAllChannel?: boolean;
    coverageChannels?: string[];
    seats: Array<OffsiteSeatInput>;
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdItem: boolean;
    coverageAdItemIds: UnifiedAdItemProjection[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.CarterCreativeLevel]: {
    metrics: string[];
    coverAllChannel?: boolean;
    coverageChannels?: string[];
    seats: Array<OffsiteSeatInput>;
    coverAllCampaign: boolean;
    coverageCampaignIds: UnifiedCampaign[];
    coverAllAdItem: boolean;
    coverageAdItemIds: UnifiedAdItemProjection[];
    coverAllCreative: boolean;
    coverageCreativeIds: UnifiedCreativeProjection[];
    coverAllAdvertiser?: boolean | null;
    coverageAdvertiserIds: Advertiser[] | null;
    coverAllParentAdvertiser?: boolean | null;
    coverageParentAdvertiserIds: ParentCompanyWithId[];
  };
  [ReportType.Deal]: {
    metrics: string[];
    coverAllDeals: boolean;
    coverageDealIds: Array<{ id: string }>;
  };
  email: {
    allowEmailReport: boolean;
    recipients?: UserAdvanced[];
    recipientIds: Maybe<string>[];
    recipientEmails: Maybe<string>[];
  };
};

export interface IReportParentAdvertiserSelection {
  reportType:
    | ReportType.Campaign
    | ReportType.AdItem
    | ReportType.Creative
    | ReportType.Wallet
    | ReportType.Financial
    | ReportType.ShareOfVoice
    | ReportType.ChannelLevelAdItem
    | ReportType.UnifiedCampaign
    | ReportType.UnifiedAdItem
    | ReportType.UnifiedCreative
    | ReportType.CarterCampaignLevel
    | ReportType.CarterAdItemLevel
    | ReportType.CarterCreativeLevel;
  isEditMode?: boolean;
  enableBorderTop?: boolean;
}
