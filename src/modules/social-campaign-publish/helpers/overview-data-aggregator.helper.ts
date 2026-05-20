import { HierarchicalMediaPlanSaveResult } from 'types';
import { getAdItemDayDifference } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
import { BudgetSummary, ChannelBudgetAllocation } from './media-plan-types';
import { calculateReadyScore, generatePrePublishChecks } from './pre-publish-validator.helper';

type DspChannelLite = {
  code: string;
  name: string;
  logoUrl: string;
  isEnabled: boolean;
};

const getBrandColor = (code: string | undefined | null): string => {
  const brandColors: Record<string, string> = {
    META_ADS: '#438FF4',
    META_FACEBOOK: '#1877F2',
    META_INSTAGRAM: '#E1306C',
    YAHOO_DSP: '#9355FE',
    GOOGLE_ADS: '#4285F4',
    DV360: '#4285F4',
    SNAPCHAT: '#FFE135',
    PINTEREST: '#E60023',
    TIKTOK: '#69C9DF',
    TRADE_DESK: '#FF4500',
  };
  if (!code) return '#6B7280';
  return brandColors[code] || '#6B7280';
};

function computeDurationDays(mediaPlanData: HierarchicalMediaPlanSaveResult): number {
  const campaigns = mediaPlanData?.campaigns || [];
  const allAdItems = campaigns.flatMap((c) => c?.adItems || []);

  let earliestStart: string | Date | null = null;
  let latestEnd: string | Date | null = null;

  campaigns.forEach((campaign) => {
    if (campaign?.startDate) {
      const startDate = new Date(campaign.startDate);
      if (!earliestStart || startDate < new Date(earliestStart)) {
        earliestStart = campaign.startDate;
      }
    }
    if (campaign?.endDate) {
      const endDate = new Date(campaign.endDate);
      if (!latestEnd || endDate > new Date(latestEnd)) {
        latestEnd = campaign.endDate;
      }
    }
  });

  const start = earliestStart || allAdItems?.[0]?.startDate || null;
  const end = latestEnd || allAdItems?.[0]?.endDate || null;
  if (!start || !end) return 0;
  return getAdItemDayDifference(start, end);
}

export function generateOverviewTabData(mediaPlanData: HierarchicalMediaPlanSaveResult, dspChannels: DspChannelLite[]) {
  const campaigns = mediaPlanData?.campaigns || [];
  const totalBudget = campaigns.reduce((sum, c) => sum + (c?.totalBudget || 0), 0);
  const allAdItems = campaigns.flatMap((c) => c?.adItems || []);
  const allCreatives = campaigns.flatMap((c) => (c?.adItems || []).flatMap((a) => a?.creatives || []));
  const durationDays = computeDurationDays(mediaPlanData);

  const prePublishChecks = generatePrePublishChecks(mediaPlanData);
  const readyScore = calculateReadyScore(prePublishChecks);

  const budgetSummary: BudgetSummary = {
    totalBudget,
    dspCampaigns: campaigns.length,
    adItems: allAdItems.length,
    creatives: allCreatives.length,
    durationDays,
    readyScore,
  };

  const totalForPct = totalBudget > 0 ? totalBudget : 1;
  const channelAllocations: ChannelBudgetAllocation[] = campaigns.map((c) => {
    const code = c?.dspCode || '';
    const meta = dspChannels.find((ch) => ch.code === code);
    const name = meta?.name?.replace(/dsp/i, '').trim() || code || 'Channel';
    const current = c?.totalBudget || 0;
    return {
      channelCode: code,
      channelName: name,
      channelColor: getBrandColor(code),
      minBudget: 0,
      currentBudget: current,
      percentage: Math.round((current / totalForPct) * 100),
    };
  });

  return {
    budgetSummary,
    channelAllocations,
    prePublishChecks,
    dspChannels,
  };
}
