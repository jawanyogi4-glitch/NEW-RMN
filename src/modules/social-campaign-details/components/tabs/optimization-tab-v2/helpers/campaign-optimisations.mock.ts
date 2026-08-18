import {
  CampaignOptimisationExecutionType,
  CampaignOptimisationRecommendationStatus,
  CampaignOptimisationSeverity,
  CampaignOptimisationsResponse,
  CampaignOptimisationState,
  UnifiedCampaign,
} from 'types';
import { CampaignBudgetSummary, flattenCampaignGroups } from './campaign-optimisations.helper';

export const MOCK_CAMPAIGN_GROUP_ID = 'mock-campaign-level';

export const MOCK_CAMPAIGN_BUDGET_SUMMARY: CampaignBudgetSummary = {
  budget: 1_240_000,
  spent: 1_080_000,
  left: 161_000,
};

export function isMockCampaignGroup(groupId: string): boolean {
  return groupId === MOCK_CAMPAIGN_GROUP_ID;
}

export function buildMockCampaignOptimisationsResponse(campaign?: UnifiedCampaign): CampaignOptimisationsResponse {
  const campaignName = campaign?.name ?? 'Summer Sale 2026';

  return {
    dspCampaigns: [
      {
        dspCampaignId: MOCK_CAMPAIGN_GROUP_ID,
        dspCampaignName: campaignName,
        adItems: [
          {
            dspAdItemId: 'mock-campaign-ad-item',
            dspAdItemName: campaignName,
            unifiedAdItemName: campaignName,
            channelCode: 'CROSS_CHANNEL',
            spend: 0,
            state: CampaignOptimisationState.Attention,
            headline: 'Campaign-level optimisations',
            recommendations: [
              {
                id: 'mock-rec-reallocate-budget',
                scope: 'CAMPAIGN' as never,
                severity: CampaignOptimisationSeverity.Critical,
                status: CampaignOptimisationRecommendationStatus.Pending,
                title: 'Reallocate $38K from lagging channels to top performers',
                problem:
                  'The Trade Desk is pacing at 66% on a 1.4x ROAS while DV360 and Meta clear 2.8–3.2x. Budget is sitting idle on your weakest channel.',
                howApplied:
                  'Carter shifts $38K from The Trade Desk to DV360 and Meta over the next 3 days, respecting daily pacing caps on each destination channel.',
                riskLevel: 'Medium',
                executionType: CampaignOptimisationExecutionType.Manual,
                impactLabel: '+$120K',
                impactMetric: 'ROAS',
                projectedImpact: {
                  label: 'Blended ROAS 2.1x → 2.3–2.4x',
                  metric: 'ROAS',
                },
                isBlocked: false,
              },
              {
                id: 'mock-rec-extend-flight',
                scope: 'CAMPAIGN' as never,
                severity: CampaignOptimisationSeverity.Warning,
                status: CampaignOptimisationRecommendationStatus.Pending,
                title: 'Extend flight 10 days to fully deploy budget',
                problem:
                  '$161K (13%) is unspent at day 27 of the flight. At the current pace the campaign will under-deliver against plan.',
                howApplied:
                  'Carter extends the campaign end date by 10 days and redistributes remaining budget evenly across active channels.',
                riskLevel: 'Low',
                executionType: CampaignOptimisationExecutionType.Auto,
                impactLabel: '100%',
                impactMetric: 'PACING',
                projectedImpact: {
                  label: 'Budget spent 87% → 100%',
                  metric: 'PACING',
                },
                isBlocked: false,
              },
              {
                id: 'mock-rec-raise-budget',
                scope: 'CAMPAIGN' as never,
                severity: CampaignOptimisationSeverity.Low,
                status: CampaignOptimisationRecommendationStatus.Pending,
                title: 'Raise total campaign budget 12% while ROAS holds',
                problem:
                  'Meta and DV360 hit their channel caps on the days they beat ROAS targets — winnable volume is going unspent.',
                howApplied:
                  'Carter increases total campaign budget by 12% and allocates the uplift proportionally to Meta and DV360 based on recent ROAS performance.',
                riskLevel: 'Low',
                executionType: CampaignOptimisationExecutionType.Auto,
                impactLabel: '+15%',
                impactMetric: 'REACH',
                projectedImpact: {
                  label: 'Reach · Blended ROAS stays ≥ 2.4x',
                  metric: 'REACH',
                },
                isBlocked: false,
              },
            ],
          },
        ],
      },
    ],
  };
}

export function withMockCampaignOptimisationsIfEmpty(
  response?: CampaignOptimisationsResponse | null,
  campaign?: UnifiedCampaign,
): CampaignOptimisationsResponse | null | undefined {
  if (!campaign?.id) return response;

  const campaignRecCount = flattenCampaignGroups(response).reduce(
    (count, group) => count + group.recommendations.length,
    0,
  );
  if (campaignRecCount > 0) return response;

  const mock = buildMockCampaignOptimisationsResponse(campaign);
  if (!response?.dspCampaigns?.length) return mock;

  return {
    ...response,
    dspCampaigns: [...response.dspCampaigns, ...(mock.dspCampaigns ?? [])],
  };
}
