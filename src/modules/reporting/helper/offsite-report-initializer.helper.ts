import {
  OffsiteSeatInput,
  Report,
  ReportMetric,
  ReportType,
  UnifiedAdItemProjection,
  UnifiedCampaign,
  UnifiedCreativeProjection,
} from 'types';
import logger from '@/common/logger';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { TReportForm } from './report';
import { constructAdvertiserPayload } from './create-report.helper';

const getInitialSelectedChannels = async (report: Report) => {
  const { type, coverAllChannel } = report;
  if (
    [
      ReportType.ChannelLevelAdItem,
      ReportType.CarterCampaignLevel,
      ReportType.CarterAdItemLevel,
      ReportType.CarterCreativeLevel,
    ].includes(type as ReportType)
  ) {
    let coverageChannels = report.coverageChannels as Array<string>;
    if (coverAllChannel) {
      const channels = await new DSPChannelsService().getSeats();
      coverageChannels = channels?.map(item => item?.channelCode as string) ?? [];
    }
    return {
      coverAllChannel: !!coverAllChannel,
      coverageChannels,
    };
  }
  return {};
};

const getInitialSelectedUnifiedCampaigns = async (report: Report) => {
  const { coverAllCampaign } = report;
  let coverageCampaignIds: UnifiedCampaign[] = [];
  const isReportApplicable = [
    ReportType.UnifiedCampaign,
    ReportType.CarterCampaignLevel,
    ReportType.UnifiedAdItem,
    ReportType.CarterAdItemLevel,
    ReportType.UnifiedCreative,
    ReportType.CarterCreativeLevel,
    ReportType.ChannelLevelAdItem,
  ].includes(report.type as ReportType);
  if (!coverAllCampaign && Number(report.coverageCampaignIds?.length) > 0 && isReportApplicable) {
    const campaignService = new UnifiedCampaignService();
    try {
      const response = await campaignService.getUnifiedCampaigns({
        page: 1,
        pageSize: Number(report.coverageCampaignIds?.length),
        filters: {
          campaignIds: report.coverageCampaignIds,
        },
      });
      coverageCampaignIds = (response?.content as UnifiedCampaign[]) ?? [];
    } catch (error) {
      logger.error(error);
      coverageCampaignIds = [];
    }
  }
  return {
    coverAllCampaign: !!coverAllCampaign,
    coverageCampaignIds,
  };
};

const getInitialSelectedUnifiedAdItems = async (report: Report) => {
  const { coverAllAdItem } = report;
  const isReportApplicable = [
    ReportType.UnifiedAdItem,
    ReportType.CarterAdItemLevel,
    ReportType.UnifiedCreative,
    ReportType.CarterCreativeLevel,
  ].includes(report.type as ReportType);
  let coverageAdItemIds: UnifiedAdItemProjection[] = [];
  if (!coverAllAdItem && Number(report.coverageAdItemIds?.length) > 0 && isReportApplicable) {
    const adItemService = new UnifiedAdItemService();
    try {
      const response = await adItemService.getUnifiedAdItemsList({
        page: 1,
        pageSize: Number(report.coverageAdItemIds?.length),
        filters: {
          id: report.coverageAdItemIds,
        },
      });
      coverageAdItemIds = (response?.searchUnifiedAdItems?.content as UnifiedAdItemProjection[]) ?? [];
    } catch (error) {
      logger.error(error);
      coverageAdItemIds = [];
    }
  }
  return {
    coverAllAdItem: !!coverAllAdItem,
    coverageAdItemIds,
  };
};

const getInitialSelectedUnifiedCreatives = async (report: Report) => {
  const { coverAllCreative } = report;
  const isReportApplicable = [ReportType.UnifiedCreative, ReportType.CarterCreativeLevel].includes(
    report.type as ReportType,
  );
  let coverageCreativeIds: UnifiedCreativeProjection[] = [];
  if (!coverAllCreative && Number(report.coverageCreativeIds?.length) > 0 && isReportApplicable) {
    const creativeService = new UnifiedCreativeService();
    try {
      const response = await creativeService.getUnifiedCreativeList({
        page: 1,
        pageSize: Number(report.coverageCreativeIds?.length),
        filters: {
          id: report.coverageCreativeIds,
        },
      });
      coverageCreativeIds = (response?.searchUnifiedCreatives?.content as UnifiedCreativeProjection[]) ?? [];
    } catch (error) {
      logger.error(error);
      coverageCreativeIds = [];
    }
  }
  return {
    coverAllCreative: !!coverAllCreative,
    coverageCreativeIds,
  };
};

export const constructUnifiedCampaignPayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.UnifiedCampaign) {
    const [initialCampaignSelection, initialAdvertisers] = await Promise.all([
      getInitialSelectedUnifiedCampaigns(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...formInitialValues,
      ...initialCampaignSelection,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return formInitialValues;
};

export const constructUnifiedAdItemPayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.UnifiedAdItem) {
    const [initialCampaignSelection, initialAdItemSelection, initialAdvertisers] = await Promise.all([
      getInitialSelectedUnifiedCampaigns(report),
      getInitialSelectedUnifiedAdItems(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...formInitialValues,
      ...initialCampaignSelection,
      ...initialAdItemSelection,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return formInitialValues;
};

export const constructUnifiedCreativePayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.UnifiedCreative) {
    const [initialCampaignSelection, initialAdItemSelection, initialCreativeSelection, initialAdvertisers] =
      await Promise.all([
        getInitialSelectedUnifiedCampaigns(report),
        getInitialSelectedUnifiedAdItems(report),
        getInitialSelectedUnifiedCreatives(report),
        constructAdvertiserPayload(report),
      ]);
    return {
      ...formInitialValues,
      ...initialCampaignSelection,
      ...initialAdItemSelection,
      ...initialCreativeSelection,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return formInitialValues;
};

export const constructCarterUnifiedCampaignPayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, seats = [], type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.CarterCampaignLevel) {
    const [initialCampaignSelection, initialChannels, initialAdvertisers] = await Promise.all([
      getInitialSelectedUnifiedCampaigns(report),
      getInitialSelectedChannels(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...formInitialValues,
      ...initialCampaignSelection,
      ...initialChannels,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
      seats: (seats?.map(item => ({ channelCode: item.channelCode, seatIds: item.seatIds })) ??
        []) as Array<OffsiteSeatInput>,
    };
  }
  return formInitialValues;
};

export const constructCarterUnifiedAdItemPayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, seats = [], type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.CarterAdItemLevel) {
    const [initialCampaignSelection, initialAdItemSelection, initialChannels, initialAdvertisers] = await Promise.all([
      getInitialSelectedUnifiedCampaigns(report),
      getInitialSelectedUnifiedAdItems(report),
      getInitialSelectedChannels(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...formInitialValues,
      ...initialCampaignSelection,
      ...initialAdItemSelection,
      ...initialChannels,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
      seats: (seats?.map(item => ({ channelCode: item.channelCode, seatIds: item.seatIds })) ??
        []) as Array<OffsiteSeatInput>,
    };
  }
  return formInitialValues;
};

export const constructCarterUnifiedCreativePayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, seats = [], type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.CarterCreativeLevel) {
    const [
      initialCampaignSelection,
      initialAdItemSelection,
      initialCreativeSelection,
      initialChannels,
      initialAdvertisers,
    ] = await Promise.all([
      getInitialSelectedUnifiedCampaigns(report),
      getInitialSelectedUnifiedAdItems(report),
      getInitialSelectedUnifiedCreatives(report),
      getInitialSelectedChannels(report),
      constructAdvertiserPayload(report),
    ]);
    return {
      ...formInitialValues,
      ...initialCampaignSelection,
      ...initialAdItemSelection,
      ...initialCreativeSelection,
      ...initialChannels,
      ...initialAdvertisers,
      metrics: metrics as Array<ReportMetric>,
      seats: (seats?.map(item => ({ channelCode: item.channelCode, seatIds: item.seatIds })) ??
        []) as Array<OffsiteSeatInput>,
    };
  }
  return formInitialValues;
};

export const constructCarterDealIdPayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, coverAllDeals, coverageDealIds, type } = report;
  const formInitialValues = (initialValues as any)[type as ReportType];
  if (type === ReportType.Deal) {
    return {
      ...formInitialValues,
      coverAllDeals: !!coverAllDeals,
      coverageDealIds: coverageDealIds?.map(item => ({ id: item })) || [],
      metrics: metrics as Array<ReportMetric>,
    };
  }
  return formInitialValues;
};

export const constructChannelTypePayload = async (report: Report, initialValues: TReportForm) => {
  const { metrics, type } = report;
  if (type === ReportType.ChannelLevelAdItem) {
    const advertisers = await constructAdvertiserPayload(report);
    const basePayload = await getInitialSelectedUnifiedCampaigns(report);
    const initialChannels = await getInitialSelectedChannels(report);
    return {
      ...initialValues.CHANNEL_LEVEL_AD_ITEM,
      ...basePayload,
      ...advertisers,
      metrics: metrics as Array<ReportMetric>,
      ...initialChannels,
      seats: (report.seats?.map(item => ({ channelCode: item.channelCode, seatIds: item.seatIds })) ??
        []) as Array<OffsiteSeatInput>,
    };
  }
  return initialValues.CHANNEL_LEVEL_AD_ITEM;
};
