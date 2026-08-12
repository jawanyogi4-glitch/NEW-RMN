import {
  AdItemOptimisation,
  CampaignOptimisationFilters,
  CampaignOptimisationRecommendation,
  CampaignOptimisationRecommendationStatus,
  CampaignOptimisationsResponse,
  DspCampaignGroup,
  DspChannel,
  UnifiedCampaign,
} from 'types';
import { deriveWinRate } from '@/modules/social-campaign-details/helpers/optimization-tab.helper';

const METRIC_STRIP_TARGETS: Record<string, { target: number; targetLabel: string; higherIsBetter: boolean }> = {
  // API CTR is a decimal ratio (e.g. 0.1023 = 10.23%); target is stored in the same unit.
  ctr: { target: 0.014, targetLabel: '1.4%', higherIsBetter: true },
  roas: { target: 2.4, targetLabel: '2.4x', higherIsBetter: true },
  cpm: { target: 8.2, targetLabel: '$8.20', higherIsBetter: false },
  cpc: { target: 0.61, targetLabel: '$0.61', higherIsBetter: false },
  winRate: { target: 24, targetLabel: '24%', higherIsBetter: true },
};

const METRIC_FILTER_BY_CARD_ID: Record<string, string> = {
  ctr: 'CTR',
  roas: 'ROAS',
  cpm: 'CPM',
  cpc: 'CPC',
  winRate: 'WIN_RATE',
};

export type SeverityLevel = 'critical' | 'warning' | 'low';
export type RecStatus = 'pending' | 'applied' | 'failed' | 'applying';
export type AdItemState = 'attention' | 'performing';
export type RiskLevel = 'Low' | 'Medium' | 'High';
export type StatusFilter = 'open' | 'applied' | 'all';

export type ViewRecommendation = {
  id: string;
  /** Stable per-row key for React lists and checkbox selection (avoids duplicate rec.id collisions). */
  rowKey: string;
  recType?: string | null;
  scope?: string | null;
  severity: SeverityLevel;
  metric?: string | null;
  placementKey?: string | null;
  placementDisplayName?: string | null;
  title: string;
  problem: string;
  howApplied: string;
  riskLevel: RiskLevel;
  impactLabel?: string | null;
  impactMetric?: string | null;
  projectedImpactLabel?: string | null;
  executionType?: string | null;
  status: RecStatus;
  isBlocked: boolean;
  blockReason?: string | null;
  channelCode: string;
};

export type ViewAdItemGroup = {
  id: string;
  dspCampaignId: string;
  dspCampaignName: string;
  name: string;
  channelCode: string;
  channelLogoUrl?: string;
  state: AdItemState;
  headline: string;
  spend?: number | null;
  ctr?: number | null;
  cpm?: number | null;
  cpc?: number | null;
  roas?: number | null;
  bidStrategy?: string | null;
  actualValue?: number | null;
  benchmarkValue?: number | null;
  actualValueLabel?: string | null;
  benchmarkValueLabel?: string | null;
  recommendations: ViewRecommendation[];
};

export type AdItemHeadlineDisplay = {
  text: string;
  colorKey: 'green-700' | 'red-700';
};

const LOWER_IS_BETTER_HEADLINE_METRICS = new Set(['CPM', 'CPC']);

function parseHeadlineMetric(headline: string): string | null {
  const match = headline.trim().match(/^(CTR|ROAS|CPM|CPC|Win Rate)\b/i);
  if (!match) return null;
  return match[1].toUpperCase() === 'WIN RATE' ? 'WIN_RATE' : match[1].toUpperCase();
}

function parseHeadlineComparisonValues(headline: string): { actual?: number; benchmark?: number } {
  const match = headline.match(/\$([\d.]+)\s+vs\s+\$([\d.]+)/i);
  if (!match) return {};
  return { actual: Number(match[1]), benchmark: Number(match[2]) };
}

export function getAdItemHeadlineDisplay(group: ViewAdItemGroup): AdItemHeadlineDisplay {
  const metric = parseHeadlineMetric(group.headline);
  const isCostMetric = metric != null && LOWER_IS_BETTER_HEADLINE_METRICS.has(metric);
  const parsedValues = parseHeadlineComparisonValues(group.headline);
  const actual = group.actualValue ?? parsedValues.actual ?? null;
  const benchmark = group.benchmarkValue ?? parsedValues.benchmark ?? null;

  if (isCostMetric && actual != null && benchmark != null) {
    const comparison =
      group.headline ||
      (group.actualValueLabel && group.benchmarkValueLabel
        ? `${metric} ${group.actualValueLabel} vs ${group.benchmarkValueLabel} target`
        : '');
    const onTarget = actual <= benchmark;

    return {
      text: onTarget ? `${comparison} — On Target` : `${comparison} — Above Target`,
      colorKey: onTarget ? 'green-700' : 'red-700',
    };
  }

  return {
    text: group.headline,
    colorKey: group.state === 'attention' ? 'red-700' : 'green-700',
  };
}

export type ViewCampaignGroup = {
  id: string;
  dspCampaignName: string;
  recommendations: ViewRecommendation[];
};

export type MetricStripCard = {
  id: string;
  label: string;
  value: string;
  targetLabel: string;
  raw: number;
  target: number;
  higherIsBetter: boolean;
  onTarget: boolean;
  offPct: number;
};

const SEV_ORDER: Record<SeverityLevel, number> = { critical: 0, warning: 1, low: 2 };

export function normalizeSeverity(severity?: string | null): SeverityLevel {
  const s = severity?.toUpperCase();
  if (s === 'CRITICAL') return 'critical';
  if (s === 'WARNING') return 'warning';
  return 'low';
}

export function normalizeRecStatus(status?: string | null): RecStatus {
  const s = status?.toUpperCase();
  if (s === 'EXECUTED' || s === 'APPLIED') return 'applied';
  if (s === 'FAILED') return 'failed';
  if (s === 'APPLYING') return 'applying';
  return 'pending';
}

export function normalizeRiskLevel(riskLevel?: string | null): RiskLevel {
  if (!riskLevel) return 'Medium';
  if (riskLevel.toLowerCase().includes('low')) return 'Low';
  if (riskLevel.toLowerCase().includes('high')) return 'High';
  return 'Medium';
}

export function normalizeAdItemState(state?: string | null): AdItemState {
  return state?.toLowerCase() === 'attention' ? 'attention' : 'performing';
}

function buildRecommendationRowKey(groupId: string, rec: CampaignOptimisationRecommendation, index: number): string {
  return [
    groupId,
    String(rec.id ?? ''),
    rec.recType ?? '',
    rec.placementKey ?? '',
    rec.metric ?? '',
    String(index),
  ].join('::');
}

function mapRecommendation(
  rec: CampaignOptimisationRecommendation,
  channelCode: string,
  groupId: string,
  index: number,
): ViewRecommendation {
  return {
    id: String(rec.id ?? ''),
    rowKey: buildRecommendationRowKey(groupId, rec, index),
    recType: rec.recType,
    scope: rec.scope,
    severity: normalizeSeverity(rec.severity),
    metric: rec.metric,
    placementKey: rec.placementKey,
    placementDisplayName: rec.placementDisplayName,
    title: rec.title ?? '',
    problem: rec.problem ?? '',
    howApplied: rec.howApplied ?? '',
    riskLevel: normalizeRiskLevel(rec.riskLevel),
    impactLabel: rec.impactLabel,
    impactMetric: rec.impactMetric,
    projectedImpactLabel: rec.projectedImpact?.label,
    executionType: rec.executionType,
    status: normalizeRecStatus(rec.status),
    isBlocked: !!rec.isBlocked,
    blockReason: rec.blockReason,
    channelCode,
  };
}

export function getChannelLogoUrl(campaign?: UnifiedCampaign, channelCode?: string | null): string | undefined {
  if (!channelCode || !campaign?.dspChannels) return undefined;
  const normalized = channelCode.toLowerCase();
  const channel = (campaign.dspChannels as DspChannel[]).find(
    ch =>
      ch.code === channelCode ||
      ch.name === channelCode ||
      ch.code?.toLowerCase() === normalized ||
      ch.name?.toLowerCase() === normalized ||
      ch.name?.toLowerCase().includes(normalized) ||
      normalized.includes(ch.name?.toLowerCase() ?? ''),
  );
  return channel?.logoUrl ?? undefined;
}

function isCampaignLevelRecommendation(rec: CampaignOptimisationRecommendation): boolean {
  return rec.scope?.toUpperCase() === 'CAMPAIGN';
}

export function flattenOptimisationResponse(
  response?: CampaignOptimisationsResponse | null,
  campaign?: UnifiedCampaign,
): ViewAdItemGroup[] {
  const groups: ViewAdItemGroup[] = [];
  (response?.dspCampaigns ?? []).forEach(dspCampaign => {
    if (!dspCampaign) return;
    (dspCampaign.adItems ?? []).forEach(adItem => {
      if (!adItem?.dspAdItemId) return;
      const channelCode = adItem.channelCode ?? '';
      groups.push(mapAdItemGroup(adItem, dspCampaign, channelCode, campaign));
    });
  });
  return sortAdItemGroups(groups);
}

export function flattenCampaignGroups(response?: CampaignOptimisationsResponse | null): ViewCampaignGroup[] {
  const groups: ViewCampaignGroup[] = [];

  (response?.dspCampaigns ?? []).forEach(dspCampaign => {
    if (!dspCampaign?.dspCampaignId) return;

    const seenIds = new Set<string>();
    const recommendations: ViewRecommendation[] = [];

    (dspCampaign.adItems ?? []).forEach(adItem => {
      if (!adItem) return;
      const channelCode = adItem.channelCode ?? '';
      (adItem.recommendations ?? []).forEach(rec => {
        if (!rec || !isCampaignLevelRecommendation(rec)) return;
        const id = String(rec.id ?? '');
        if (!id || seenIds.has(id)) return;
        seenIds.add(id);
        recommendations.push(
          mapRecommendation(rec, channelCode, dspCampaign.dspCampaignId ?? '', recommendations.length),
        );
      });
    });

    groups.push({
      id: dspCampaign.dspCampaignId,
      dspCampaignName: dspCampaign.dspCampaignName ?? '',
      recommendations,
    });
  });

  return groups;
}

function mapAdItemGroup(
  adItem: AdItemOptimisation,
  dspCampaign: DspCampaignGroup,
  channelCode: string,
  campaign?: UnifiedCampaign,
): ViewAdItemGroup {
  const groupId = adItem.dspAdItemId ?? '';
  const recommendations = (adItem.recommendations ?? [])
    .filter((r): r is CampaignOptimisationRecommendation => !!r && !isCampaignLevelRecommendation(r))
    .map((r, index) => mapRecommendation(r, channelCode, groupId, index));

  return {
    id: adItem.dspAdItemId ?? '',
    dspCampaignId: dspCampaign.dspCampaignId ?? '',
    dspCampaignName: dspCampaign.dspCampaignName ?? '',
    name: adItem.dspAdItemName ?? adItem.unifiedAdItemName ?? '',
    channelCode,
    channelLogoUrl: getChannelLogoUrl(campaign, channelCode),
    state: normalizeAdItemState(adItem.state),
    headline: adItem.headline ?? '',
    spend: adItem.spend,
    ctr: adItem.ctr,
    cpm: adItem.cpm,
    cpc: adItem.cpc,
    roas: adItem.roas,
    bidStrategy: adItem.bidStrategy,
    actualValue: adItem.actualValue != null ? Number(adItem.actualValue) : null,
    benchmarkValue: adItem.benchmarkValue != null ? Number(adItem.benchmarkValue) : null,
    actualValueLabel: adItem.actualValueLabel,
    benchmarkValueLabel: adItem.benchmarkValueLabel,
    recommendations,
  };
}

export function sortAdItemGroups(groups: ViewAdItemGroup[]): ViewAdItemGroup[] {
  return [...groups].sort((a, b) => {
    if (a.state !== b.state) return a.state === 'attention' ? -1 : 1;
    const openA = a.recommendations.filter(r => isOpenRec(r.status)).length;
    const openB = b.recommendations.filter(r => isOpenRec(r.status)).length;
    return openB - openA;
  });
}

export function isOpenRec(status: RecStatus): boolean {
  return status === 'pending' || status === 'failed';
}

export function isAutoExecutionType(executionType?: string | null): boolean {
  return executionType?.toUpperCase() === 'AUTO';
}

export function isAppliableRecommendation(
  rec: Pick<ViewRecommendation, 'isBlocked' | 'executionType'>,
  status: RecStatus,
): boolean {
  return (
    isAutoExecutionType(rec.executionType) &&
    !rec.isBlocked &&
    (status === 'pending' || status === 'failed')
  );
}

export function sortRecommendations(recs: ViewRecommendation[]): ViewRecommendation[] {
  return [...recs].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
}

export type OptimisationFilters = {
  statusFilter: StatusFilter;
  severityFilter: SeverityLevel | null;
  channelFilter: string[];
  metricFilter: string | null;
};

export type ServerAppliedFilters = {
  channel: boolean;
  metric: boolean;
  severity: boolean;
  status: boolean;
};

export function getServerAppliedFilters(filters: OptimisationFilters): ServerAppliedFilters {
  return {
    channel: filters.channelFilter.length === 1,
    metric: !!filters.metricFilter,
    severity: !!filters.severityFilter,
    status: filters.statusFilter === 'applied',
  };
}

export function buildCampaignOptimisationApiFilters(
  campaignId: string,
  filters: OptimisationFilters,
): CampaignOptimisationFilters {
  const apiFilters: CampaignOptimisationFilters = { campaignId };

  if (filters.channelFilter.length === 1) {
    apiFilters.channelCode = filters.channelFilter[0];
  }

  if (filters.metricFilter) {
    apiFilters.metric = METRIC_FILTER_BY_CARD_ID[filters.metricFilter] ?? filters.metricFilter.toUpperCase();
  }

  if (filters.severityFilter) {
    apiFilters.severity = filters.severityFilter.toUpperCase();
  }

  if (filters.statusFilter === 'applied') {
    apiFilters.recommendationStatus = CampaignOptimisationRecommendationStatus.Executed;
  }

  return apiFilters;
}

export type BudgetPacingChannel = {
  code: string;
  name: string;
  logoUrl?: string;
};

export function resolveChannelLogoUrl(
  channelCode: string,
  campaign?: UnifiedCampaign,
  budgetPacingChannels: BudgetPacingChannel[] = [],
): string | undefined {
  return (
    getChannelLogoUrl(campaign, channelCode) ??
    budgetPacingChannels.find(
      ch =>
        ch.code === channelCode ||
        ch.name === channelCode ||
        ch.code.toLowerCase() === channelCode.toLowerCase() ||
        ch.name.toLowerCase() === channelCode.toLowerCase(),
    )?.logoUrl
  );
}

export function buildBudgetPacingChannels(
  crossPlatformChannelPerformance?: Array<{
    name?: string | null;
    metrics?: Record<string, number> | null;
  } | null> | null,
  campaign?: UnifiedCampaign,
): BudgetPacingChannel[] {
  const budgetData = crossPlatformChannelPerformance?.find(item => item?.name === 'BUDGET')?.metrics ?? {};
  const channelCodes = Object.keys(budgetData);

  if (channelCodes.length > 0) {
    return channelCodes.map(code => {
      const dspChannel = (campaign?.dspChannels as DspChannel[] | undefined)?.find(c => c?.code === code);
      return {
        code,
        name: dspChannel?.name ?? code,
        logoUrl: dspChannel?.logoUrl ?? undefined,
      };
    });
  }

  return ((campaign?.dspChannels as DspChannel[] | undefined) ?? [])
    .filter((ch): ch is DspChannel => !!ch?.code)
    .map(ch => ({
      code: ch.code as string,
      name: ch.name ?? (ch.code as string),
      logoUrl: ch.logoUrl ?? undefined,
    }));
}

export function buildChannelsFromOptimisationsResponse(
  response?: CampaignOptimisationsResponse | null,
  campaign?: UnifiedCampaign,
): BudgetPacingChannel[] {
  const channelCodes = new Set<string>();
  (response?.dspCampaigns ?? []).forEach(dspCampaign => {
    dspCampaign?.adItems?.forEach(adItem => {
      if (adItem?.channelCode) channelCodes.add(adItem.channelCode);
    });
  });

  return Array.from(channelCodes).map(channelCode => {
    const dspChannel = (campaign?.dspChannels as DspChannel[] | undefined)?.find(
      c => c.code === channelCode || c.name === channelCode,
    );
    return {
      code: dspChannel?.code ?? channelCode,
      name: dspChannel?.name ?? channelCode,
      logoUrl: dspChannel?.logoUrl ?? undefined,
    };
  });
}

export function channelMatchesFilter(
  adItemChannelCode: string,
  channelFilter: string[],
  campaign?: UnifiedCampaign,
): boolean {
  if (channelFilter.length === 0) return true;
  const normalized = adItemChannelCode.toLowerCase();
  return channelFilter.some(filter => {
    const filterLower = filter.toLowerCase();
    if (filterLower === normalized) return true;
    const dsp = (campaign?.dspChannels as DspChannel[] | undefined)?.find(c => c.code === filter || c.name === filter);
    if (dsp) {
      return dsp.code?.toLowerCase() === normalized || dsp.name?.toLowerCase() === normalized;
    }
    return false;
  });
}

export function recMatchesFilters(
  rec: ViewRecommendation,
  filters: OptimisationFilters,
  campaign?: UnifiedCampaign,
  options?: { skipChannelFilter?: boolean; serverApplied?: ServerAppliedFilters },
): boolean {
  const { statusFilter, severityFilter, channelFilter, metricFilter } = filters;
  const serverApplied = options?.serverApplied ?? getServerAppliedFilters(filters);

  if (!serverApplied.status) {
    if (statusFilter === 'open' && !isOpenRec(rec.status)) return false;
    if (statusFilter === 'applied' && rec.status !== 'applied') return false;
  }
  if (!serverApplied.severity && severityFilter && rec.severity !== severityFilter) return false;
  if (
    !serverApplied.channel &&
    !options?.skipChannelFilter &&
    channelFilter.length &&
    !channelMatchesFilter(rec.channelCode, channelFilter, campaign)
  ) {
    return false;
  }
  if (!serverApplied.metric && metricFilter) {
    const apiMetric = METRIC_FILTER_BY_CARD_ID[metricFilter] ?? metricFilter.toUpperCase();
    if (rec.metric?.toUpperCase() !== apiMetric) return false;
  }

  return true;
}

export function filterAdItemGroups(
  groups: ViewAdItemGroup[],
  filters: OptimisationFilters,
  campaign?: UnifiedCampaign,
  serverApplied: ServerAppliedFilters = getServerAppliedFilters(filters),
): Array<{ group: ViewAdItemGroup; visibleRecs: ViewRecommendation[] }> {
  const anyFilter =
    filters.severityFilter ||
    filters.channelFilter.length > 0 ||
    filters.metricFilter ||
    filters.statusFilter !== 'open';

  return groups
    .map(group => {
      const visibleRecs = sortRecommendations(
        group.recommendations.filter(r => recMatchesFilters(r, filters, campaign, { serverApplied })),
      );
      return { group, visibleRecs };
    })
    .filter(({ group, visibleRecs }) => {
      if (
        !serverApplied.channel &&
        filters.channelFilter.length &&
        !channelMatchesFilter(group.channelCode, filters.channelFilter, campaign)
      ) {
        return false;
      }
      if (visibleRecs.length > 0) return true;
      return group.state === 'performing' && !anyFilter;
    });
}

export function filterCampaignGroups(
  groups: ViewCampaignGroup[],
  filters: OptimisationFilters,
  campaign?: UnifiedCampaign,
  serverApplied: ServerAppliedFilters = getServerAppliedFilters(filters),
): Array<{ group: ViewCampaignGroup; visibleRecs: ViewRecommendation[] }> {
  return groups
    .map(group => ({
      group,
      visibleRecs: sortRecommendations(
        group.recommendations.filter(r =>
          recMatchesFilters(r, filters, campaign, { skipChannelFilter: true, serverApplied }),
        ),
      ),
    }))
    .filter(({ visibleRecs }) => visibleRecs.length > 0);
}

export function countSeverityOpen(
  adItemGroups: ViewAdItemGroup[],
  campaignGroups: ViewCampaignGroup[] = [],
): Record<SeverityLevel, number> {
  const counts: Record<SeverityLevel, number> = { critical: 0, warning: 0, low: 0 };
  [...adItemGroups, ...campaignGroups].forEach(g => {
    g.recommendations.forEach(r => {
      if (isOpenRec(r.status)) counts[r.severity]++;
    });
  });
  return counts;
}

export function countChannelOpen(
  groups: ViewAdItemGroup[],
  budgetPacingChannels: BudgetPacingChannel[] = [],
): Record<string, number> {
  const counts: Record<string, number> = {};
  budgetPacingChannels.forEach(ch => {
    counts[ch.code] = 0;
  });
  groups.forEach(g => {
    g.recommendations.forEach(r => {
      if (!isOpenRec(r.status)) return;
      const matchedChannel = budgetPacingChannels.find(
        ch =>
          ch.code === r.channelCode ||
          ch.name === r.channelCode ||
          ch.code.toLowerCase() === r.channelCode.toLowerCase(),
      );
      const key = matchedChannel?.code ?? r.channelCode;
      counts[key] = (counts[key] ?? 0) + 1;
    });
  });
  return counts;
}

export function countStatus(
  adItemGroups: ViewAdItemGroup[],
  campaignGroups: ViewCampaignGroup[] = [],
): { open: number; applied: number; all: number } {
  let open = 0;
  let applied = 0;
  let all = 0;
  [...adItemGroups, ...campaignGroups].forEach(g => {
    g.recommendations.forEach(r => {
      all++;
      if (r.status === 'applied') applied++;
      else open++;
    });
  });
  return { open, applied, all };
}

export function countPendingRecommendations(
  adItemGroups: ViewAdItemGroup[],
  campaignGroups: ViewCampaignGroup[] = [],
): number {
  return [...adItemGroups, ...campaignGroups].reduce(
    (n, g) => n + g.recommendations.filter(r => r.status === 'pending').length,
    0,
  );
}

export function countItemsWithOpenRecs(groups: ViewAdItemGroup[]): number {
  return groups.filter(g => g.recommendations.some(r => isOpenRec(r.status))).length;
}

export function getLowRiskPendingAutoRecs(
  adItemGroups: ViewAdItemGroup[],
  campaignGroups: ViewCampaignGroup[] = [],
): ViewRecommendation[] {
  return [...adItemGroups, ...campaignGroups].flatMap(g =>
    g.recommendations.filter(
      r => r.status === 'pending' && r.riskLevel === 'Low' && isAutoExecutionType(r.executionType) && !r.isBlocked,
    ),
  );
}

export function ctrToPercentPoints(ctr?: number | null): number {
  if (ctr == null || ctr <= 0) return 0;
  return ctr * 100;
}

function formatPct(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function formatCurrency(value: number): string {
  return `$${value.toFixed(2)}`;
}

function formatRoas(value: number): string {
  return `${value.toFixed(2)}x`;
}

function formatWinRate(value: number): string {
  return `${value.toFixed(1)}%`;
}

function formatMetricStripValue(id: string, raw: number): string {
  if (id === 'ctr') return formatPct(raw);
  if (id === 'roas') return formatRoas(raw);
  if (id === 'winRate') return formatWinRate(raw);
  return formatCurrency(raw);
}

function getWinRateForGroup(group: ViewAdItemGroup): number | null {
  if (group.ctr == null || group.ctr <= 0) return null;
  return deriveWinRate(ctrToPercentPoints(group.ctr));
}

export function buildMetricStripCards(groups: ViewAdItemGroup[]): MetricStripCard[] {
  const metrics: Array<{
    id: string;
    label: string;
    getVal: (g: ViewAdItemGroup) => number | null | undefined;
  }> = [
    { id: 'ctr', label: 'CTR', getVal: g => g.ctr },
    { id: 'roas', label: 'ROAS', getVal: g => g.roas },
    { id: 'cpm', label: 'CPM', getVal: g => g.cpm },
    { id: 'cpc', label: 'CPC', getVal: g => g.cpc },
    { id: 'winRate', label: 'Win Rate', getVal: getWinRateForGroup },
  ];

  const totalSpend = groups.reduce((s, g) => s + (g.spend ?? 0), 0);
  if (totalSpend <= 0) return [];

  return metrics.map(({ id, label, getVal }) => {
    let weightedSum = 0;
    let weightTotal = 0;
    groups.forEach(g => {
      const val = getVal(g);
      const weight = g.spend ?? 1;
      if (val != null && val > 0) {
        weightedSum += val * weight;
        weightTotal += weight;
      }
    });

    const { target, targetLabel, higherIsBetter } = METRIC_STRIP_TARGETS[id];
    const raw = weightTotal > 0 ? weightedSum / weightTotal : 0;
    const onTarget = higherIsBetter ? raw >= target : raw <= target;
    const offPct =
      weightTotal > 0
        ? higherIsBetter
          ? Math.round(((raw - target) / target) * 100)
          : Math.round(((target - raw) / target) * 100)
        : 0;

    return {
      id,
      label,
      value: formatMetricStripValue(id, raw),
      targetLabel,
      raw,
      target,
      higherIsBetter,
      onTarget,
      offPct,
    };
  });
}

export type CampaignBudgetSummary = {
  spent: number;
  left: number;
  budget: number;
};

function stableBudgetLeftRatio(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return 0.1 + (Math.abs(hash) % 6) / 100;
}

export function buildCampaignBudgetSummary(
  groups: ViewAdItemGroup[],
  seed = 'campaign-budget',
  dspCampaignId?: string,
): CampaignBudgetSummary {
  const scopedGroups = dspCampaignId ? groups.filter(group => group.dspCampaignId === dspCampaignId) : groups;
  const spent = scopedGroups.reduce((sum, group) => sum + (group.spend ?? 0), 0);
  const left = spent * stableBudgetLeftRatio(dspCampaignId ?? seed);
  return { spent, left, budget: spent + left };
}

export function collectAllRecommendations(
  adItemGroups: ViewAdItemGroup[],
  campaignGroups: ViewCampaignGroup[] = [],
): ViewRecommendation[] {
  return [...campaignGroups.flatMap(g => g.recommendations), ...adItemGroups.flatMap(g => g.recommendations)];
}

export function findRecommendationByRowKey(
  rowKey: string,
  adItemGroups: ViewAdItemGroup[],
  campaignGroups: ViewCampaignGroup[] = [],
): ViewRecommendation | undefined {
  return collectAllRecommendations(adItemGroups, campaignGroups).find(rec => rec.rowKey === rowKey);
}
