import {
  AdItem,
  AdItemType,
  AdSlot,
  Campaign,
  CampaignType,
  Creative,
  Platform,
  Report,
  ReportMetric,
  ReportType,
  SupplySidePlatform,
  Wallet,
  YieldGroupResource,
} from 'types';
import logger from '@/common/logger';
import CampaignService from '@/services/campaign/campaign.service';
import AdItemService from '@/services/ad-item/ad-item.service';
import CreativeService from '@/services/creative/creative.service';
import WalletService from '@/services/wallet/wallet.service';
import YieldService from '@/services/yield/yield.service';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import { constructAdvertiserPayload } from './create-report.helper';
import { TReportForm } from './report';

const ELIGIBLE_CAMPAIGN_REPORT_TYPES = [ReportType.Campaign, ReportType.Financial];
const ELIGIBLE_AD_ITEM_REPORT_TYPES = [ReportType.AdItem, ReportType.ShareOfVoice];
const ELIGIBLE_CREATIVE_REPORT_TYPES = [ReportType.Creative];

const getInitialSelectedCampaigns = async (report: Report) => {
  const { coverAllCampaign, campaignType, type } = report;
  let coverageCampaignIds: Campaign[] = [];
  const isEligible =
    campaignType === CampaignType.Standard && ELIGIBLE_CAMPAIGN_REPORT_TYPES.includes(type as ReportType);

  if (isEligible) {
    if (!coverAllCampaign && Number(report.coverageCampaignIds?.length) > 0) {
      const campaignService = new CampaignService();
      try {
        const response = await campaignService.getCampaignsByIds(report.coverageCampaignIds ?? []);
        coverageCampaignIds = (response.data?.campaignsByIds as Campaign[]) ?? [];
      } catch (error) {
        logger.error(error);
        coverageCampaignIds = [];
      }
    }
  }
  return {
    coverAllCampaign: !!coverAllCampaign,
    coverageCampaignIds,
  };
};

const getInitialSelectedAdItems = async (report: Report) => {
  const { coverAllAdItem, campaignType, type } = report;
  let coverageAdItemIds: AdItem[] = [];
  const isEligible =
    campaignType === CampaignType.Standard && ELIGIBLE_AD_ITEM_REPORT_TYPES.includes(type as ReportType);

  if (isEligible) {
    if (!coverAllAdItem && Number(report.coverageAdItemIds?.length) > 0) {
      const adItemService = new AdItemService();
      try {
        const response = await adItemService.getAdItemsByIds(report.coverageAdItemIds ?? []);
        coverageAdItemIds = (response.data?.adItemsByIds as AdItem[]) ?? [];
      } catch (error) {
        logger.error(error);
        coverageAdItemIds = [];
      }
    }
  }
  return {
    coverAllAdItem: !!coverAllAdItem,
    coverageAdItemIds,
  };
};

const getInitialSelectedCreatives = async (report: Report) => {
  const { coverAllCreative, campaignType, type } = report;
  let coverageCreativeIds: Creative[] = [];
  const isEligible =
    campaignType === CampaignType.Standard && ELIGIBLE_CREATIVE_REPORT_TYPES.includes(type as ReportType);

  if (isEligible) {
    if (!coverAllCreative && Number(report.coverageCreativeIds?.length) > 0) {
      const creativeService = new CreativeService();
      try {
        const response = await creativeService.getCreativeByIds(report.coverageCreativeIds ?? []);
        coverageCreativeIds = (response.data?.creativesByIds as Creative[]) ?? [];
      } catch (error) {
        logger.error(error);
        coverageCreativeIds = [];
      }
    }
  }
  return {
    coverAllCreative: !!coverAllCreative,
    coverageCreativeIds,
  };
};

export const constructCampaignTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { type, metrics = [] } = report;
  if (type === ReportType.Campaign) {
    const [initialCampaigns, initialAdvertisers] = await Promise.all([
      getInitialSelectedCampaigns(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...initialValues.CAMPAIGN,
      ...initialCampaigns,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return initialValues.CAMPAIGN;
};

export const constructAdItemTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { type, metrics = [] } = report;
  if (type === ReportType.AdItem) {
    const [initialAdItems, initialAdvertisers] = await Promise.all([
      getInitialSelectedAdItems(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...initialValues.AD_ITEM,
      ...initialAdItems,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return initialValues.AD_ITEM;
};

export const constructCreativeTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics = [] } = report;
  const [initialCreatives, initialAdvertisers] = await Promise.all([
    getInitialSelectedCreatives(report),
    constructAdvertiserPayload(report),
  ]);

  return {
    ...initialValues.CREATIVE,
    ...initialCreatives,
    ...initialAdvertisers,
    metrics: metrics as Array<ReportMetric>,
  };
};

export const constructWalletTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { coverAllWallet, metrics = [] } = report;
  let coverageWalletIds: Wallet[] = [];
  if (!coverAllWallet && Number(report.coverageWalletIds?.length) > 0) {
    const walletService = new WalletService();
    try {
      const response = await walletService.getWalletsByIds(report.coverageWalletIds ?? []);
      coverageWalletIds = (response.data?.walletsByIds as Wallet[]) ?? [];
    } catch (error) {
      logger.error(error);
      coverageWalletIds = [];
    }
  }
  const advertisers = await constructAdvertiserPayload(report);
  return {
    ...initialValues.WALLET,
    ...advertisers,
    coverAllWallet: !!coverAllWallet,
    coverageWalletIds,
    metrics,
  };
};

export const constructFinancialTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { groupedFinancial, metrics = [] } = report;
  const [initialCampaigns, initialAdvertisers] = await Promise.all([
    getInitialSelectedCampaigns(report),
    constructAdvertiserPayload(report),
  ]);
  return {
    ...initialValues.FINANCIAL,
    ...initialCampaigns,
    ...initialAdvertisers,
    groupedFinancial: !!groupedFinancial,
    metrics: metrics as Array<ReportMetric>,
  };
};

export const constructInventoryTypePayload = async (
  report: Report,
  initialValues: TReportForm,
  isKeywordReport: boolean = false,
) => {
  const { coverAllInventory, coverAllPlatform, metrics = [], coverageAdTypes = [], coveragePageTypes = [] } = report;
  let coverageAdSlotIds: AdSlot[] = [];
  let coveragePlatformIds: Platform[] = [];
  if (!coverAllInventory && Number(report.coverageAdSlotIds?.length) > 0) {
    const adSlotService = new AdSlotService();
    try {
      const response = await adSlotService.adSlotsByIds(report.coverageAdSlotIds ?? []);
      coverageAdSlotIds = (response.data?.adSlotsByIds as AdSlot[]) ?? [];
    } catch (error) {
      logger.error(error);
      coverageAdSlotIds = [];
    }
  }
  if (Number(report.coveragePlatformIds?.length) > 0) {
    try {
      const platformService = new PlatformService();
      const response = await platformService.getPlatformsByIds(report.coveragePlatformIds ?? []);
      coveragePlatformIds = (response.data?.platformsByIds as Platform[]) ?? [];
    } catch (error) {
      logger.error(error);
      coveragePlatformIds = [];
    }
  }
  return {
    ...(isKeywordReport ? initialValues.INVENTORY_KEYWORD_CATEGORY : initialValues.INVENTORY),
    ...(isKeywordReport && {
      groupedInventoryKeywordCategory: !!report.groupedInventoryKeywordCategory,
    }),
    coverAllInventory: !!coverAllInventory,
    coverAllPlatform: !!coverAllPlatform,
    coverageAdSlotIds,
    coveragePlatformIds,
    coverageAdTypes: coverageAdTypes,
    coveragePageTypes: coveragePageTypes,
    metrics: metrics as Array<ReportMetric>,
  };
};

export const constructShareOfVoiceTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { type, metrics = [] } = report;
  if (type === ReportType.ShareOfVoice) {
    const [initialAdItems, initialAdvertisers] = await Promise.all([
      getInitialSelectedAdItems(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...initialValues.SHARE_OF_VOICE,
      ...initialAdItems,
      ...initialAdvertisers,
      groupedShareOfVoice: !!report.groupedShareOfVoice,
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return initialValues.SHARE_OF_VOICE;
};

export const constructYieldGroupTypePayload = async (report: Report, initialValues: TReportForm) => {
  if (report.type === ReportType.YieldGroup) {
    let coverageYieldGroupIds: Array<YieldGroupResource> = [];
    if (!report.coverAllYieldGroup) {
      const response = await new YieldService().getAllYields({
        filters: { yieldGroupIds: report.coverageYieldGroupIds },
      });
      coverageYieldGroupIds = response.content;
    }
    return {
      ...initialValues.YIELD_GROUP,
      coverageYieldGroupIds,
      coverAllYieldGroup: !!report.coverAllYieldGroup,
      coverageAdTypes: report.coverageAdTypes as Array<AdItemType>,
      metrics: report.metrics as Array<ReportMetric>,
    };
  }
  return initialValues.YIELD_GROUP;
};

export const constructSSPTypePayload = async (report: Report, initialValues: TReportForm) => {
  if (report.type === ReportType.SupplySidePlatformProvider) {
    let coverageSSPIds: Array<SupplySidePlatform> = [];
    if (!report.coverAllSSP && Number(report.coverageSSPIds?.length) > 0) {
      const response = await new YieldService().getAllSSPs({
        filters: { sspIds: report.coverageSSPIds },
      });
      coverageSSPIds = response.content;
    }
    return {
      ...initialValues.SUPPLY_SIDE_PLATFORM_PROVIDER,
      coverageSSPIds,
      coverAllSSP: !!report.coverAllSSP,
      coverageAdTypes: report.coverageAdTypes as Array<AdItemType>,
      metrics: report.metrics as Array<ReportMetric>,
    };
  }
  return initialValues.SUPPLY_SIDE_PLATFORM_PROVIDER;
};
