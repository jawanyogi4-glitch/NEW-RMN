import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Sparkles, Zap } from 'lucide-react';
import useSWR from 'swr';
import { Skeleton } from '@mui/material';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { ChannelCode, Mode, UnifiedCampaign } from 'types';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { closeDialog, showAlert, showDialog } from '@/redux/actions';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedDashboardService from '@/services/unified-dashboard/unified-dashboard.service';
import AutoApplyToggle from './components/auto-apply-toggle.component';
import InfoBanner from './components/info-banner.component';
import MetricStrip from './components/metric-strip.component';
import OptimisationsFilters from './components/optimisations-filters.component';
import AdItemGroup from './components/ad-item-group.component';
import CampaignLevelGroup from './components/campaign-level-group.component';
import {
  buildCampaignBudgetSummary,
  buildCampaignOptimisationApiFilters,
  buildMetricStripCards,
  buildBudgetPacingChannels,
  buildChannelsFromOptimisationsResponse,
  countItemsWithOpenRecs,
  countPendingRecommendations,
  countSeverityOpen,
  countStatus,
  filterAdItemGroups,
  filterCampaignGroups,
  findRecommendationByRowKey,
  flattenCampaignGroups,
  flattenOptimisationResponse,
  getLowRiskPendingAutoRecs,
  getServerAppliedFilters,
  OptimisationFilters,
  RecStatus,
  SeverityLevel,
  StatusFilter,
  ViewRecommendation,
} from './helpers/campaign-optimisations.helper';
import {
  isMockCampaignGroup,
  MOCK_CAMPAIGN_BUDGET_SUMMARY,
  withMockCampaignOptimisationsIfEmpty,
} from './helpers/campaign-optimisations.mock';
import styles from './styles/campaign-optimisations-tab.module.scss';

interface CampaignOptimisationsTabProps {
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
}

const CampaignOptimisationsTab: React.FC<CampaignOptimisationsTabProps> = ({ campaign, filteringDSPChannelCode }) => {
  const { enableMockCampaignOptimisations } = useFeatureFlag();
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const socialDashboardService = useMemo(() => new UnifiedDashboardService(), []);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | null>(null);
  const [channelFilter, setChannelFilter] = useState<string[]>(
    filteringDSPChannelCode ? [filteringDSPChannelCode] : [],
  );
  const [metricFilter, setMetricFilter] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recStatusOverrides, setRecStatusOverrides] = useState<Record<string, RecStatus>>({});
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [bulkApplying, setBulkApplying] = useState(false);
  const [autopilot, setAutopilot] = useState(false);

  const filters: OptimisationFilters = useMemo(
    () => ({
      statusFilter,
      severityFilter,
      channelFilter,
      metricFilter,
    }),
    [statusFilter, severityFilter, channelFilter, metricFilter],
  );

  const apiFilters = useMemo(
    () => (campaign?.id ? buildCampaignOptimisationApiFilters(campaign.id, filters) : null),
    [campaign?.id, filters],
  );

  const serverAppliedFilters = useMemo(() => getServerAppliedFilters(filters), [filters]);

  const {
    data: optimisationsData,
    isLoading,
    mutate: mutateOptimisations,
  } = useSWR(
    apiFilters
      ? {
          key: 'offsite-campaign-optimisations',
          apiFilters,
        }
      : null,
    async payload =>
      socialCampaignService.offsiteCampaignOptimisations({ filters: payload.apiFilters }, { silent: true }),
  );

  const { data: allOptimisationsData, mutate: mutateAllOptimisations } = useSWR(
    campaign?.id
      ? {
          key: 'offsite-campaign-optimisations-all',
          socialCampaignId: campaign.id,
        }
      : null,
    async payload =>
      socialCampaignService.offsiteCampaignOptimisations(
        { filters: { campaignId: payload.socialCampaignId } },
        { silent: true },
      ),
  );

  const { data: offsiteCampaignsSettings, mutate: mutateSettings } = useSWR(
    campaign?.id
      ? {
          key: 'offsite-campaigns-settings-v2',
          socialCampaignId: campaign.id,
        }
      : null,
    async payload =>
      socialCampaignService.GetOffsiteOptimisationCampaignSettings(
        { campaignId: Number(payload.socialCampaignId) },
        { silent: true },
      ),
  );

  useEffect(() => {
    if (offsiteCampaignsSettings) {
      setAutopilot(offsiteCampaignsSettings.mode === Mode.AutoApply);
    }
  }, [offsiteCampaignsSettings]);

  const { data: crossPlatformChannelPerformance } = useSWR(
    campaign?.id
      ? {
          key: 'optimisations-budget-pacing-channels',
          socialCampaignId: campaign.id,
        }
      : null,
    async payload =>
      socialDashboardService.CrossPlatformChannelPerformance(
        { campaignIds: [payload.socialCampaignId] },
        { silent: true },
      ),
  );

  const budgetPacingChannels = useMemo(() => {
    const fromPacing = buildBudgetPacingChannels(crossPlatformChannelPerformance, campaign);
    if (fromPacing.length) return fromPacing;
    return buildChannelsFromOptimisationsResponse(allOptimisationsData ?? optimisationsData, campaign);
  }, [crossPlatformChannelPerformance, campaign, allOptimisationsData, optimisationsData]);

  const resolvedOptimisationsData = useMemo(
    () =>
      enableMockCampaignOptimisations
        ? withMockCampaignOptimisationsIfEmpty(optimisationsData, campaign)
        : optimisationsData,
    [enableMockCampaignOptimisations, optimisationsData, campaign],
  );
  const resolvedAllOptimisationsData = useMemo(
    () =>
      enableMockCampaignOptimisations
        ? withMockCampaignOptimisationsIfEmpty(allOptimisationsData, campaign)
        : allOptimisationsData,
    [enableMockCampaignOptimisations, allOptimisationsData, campaign],
  );

  const groups = useMemo(
    () => flattenOptimisationResponse(resolvedOptimisationsData, campaign),
    [resolvedOptimisationsData, campaign],
  );
  const campaignGroups = useMemo(() => flattenCampaignGroups(resolvedOptimisationsData), [resolvedOptimisationsData]);

  const effectiveGroups = useMemo(
    () =>
      groups.map(g => ({
        ...g,
        recommendations: g.recommendations.map(r => ({
          ...r,
          status: recStatusOverrides[r.id] ?? r.status,
        })),
      })),
    [groups, recStatusOverrides],
  );

  const effectiveCampaignGroups = useMemo(
    () =>
      campaignGroups.map(g => ({
        ...g,
        recommendations: g.recommendations.map(r => ({
          ...r,
          status: recStatusOverrides[r.id] ?? r.status,
        })),
      })),
    [campaignGroups, recStatusOverrides],
  );

  const filteredGroups = useMemo(
    () => filterAdItemGroups(effectiveGroups, filters, campaign, serverAppliedFilters),
    [effectiveGroups, filters, campaign, serverAppliedFilters],
  );
  const filteredCampaignGroups = useMemo(
    () => filterCampaignGroups(effectiveCampaignGroups, filters, campaign, serverAppliedFilters),
    [effectiveCampaignGroups, filters, campaign, serverAppliedFilters],
  );

  const allGroups = useMemo(
    () => flattenOptimisationResponse(resolvedAllOptimisationsData, campaign),
    [resolvedAllOptimisationsData, campaign],
  );
  const allCampaignGroups = useMemo(
    () => flattenCampaignGroups(resolvedAllOptimisationsData),
    [resolvedAllOptimisationsData],
  );

  const effectiveAllGroups = useMemo(
    () =>
      allGroups.map(g => ({
        ...g,
        recommendations: g.recommendations.map(r => ({
          ...r,
          status: recStatusOverrides[r.id] ?? r.status,
        })),
      })),
    [allGroups, recStatusOverrides],
  );

  const effectiveAllCampaignGroups = useMemo(
    () =>
      allCampaignGroups.map(g => ({
        ...g,
        recommendations: g.recommendations.map(r => ({
          ...r,
          status: recStatusOverrides[r.id] ?? r.status,
        })),
      })),
    [allCampaignGroups, recStatusOverrides],
  );

  const metricCards = useMemo(() => buildMetricStripCards(allGroups), [allGroups]);
  const sevCounts = useMemo(
    () => countSeverityOpen(effectiveAllGroups, effectiveAllCampaignGroups),
    [effectiveAllGroups, effectiveAllCampaignGroups],
  );
  const statusCounts = useMemo(
    () => countStatus(effectiveAllGroups, effectiveAllCampaignGroups),
    [effectiveAllGroups, effectiveAllCampaignGroups],
  );
  const pendingCount = useMemo(
    () => countPendingRecommendations(effectiveAllGroups, effectiveAllCampaignGroups),
    [effectiveAllGroups, effectiveAllCampaignGroups],
  );
  const itemsWithOpen = useMemo(() => countItemsWithOpenRecs(effectiveAllGroups), [effectiveAllGroups]);
  const lowRiskPendingRecs = useMemo(
    () => getLowRiskPendingAutoRecs(effectiveAllGroups, effectiveAllCampaignGroups),
    [effectiveAllGroups, effectiveAllCampaignGroups],
  );

  const isEmpty = filteredGroups.length === 0 && filteredCampaignGroups.length === 0 && !isLoading;

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const handleUndo = (rec: ViewRecommendation) => {
    setRecStatusOverrides(prev => ({ ...prev, [rec.id]: 'pending' }));
    setStatusFilter('open');
    showAlert({
      title: `Undid "${rec.title}" — moved back to Open.`,
      variant: 'success',
      autoCloseDuration: 5000,
    });
  };

  const applyRecommendation = async (rec: ViewRecommendation) => {
    setApplyingId(rec.rowKey);
    setRecStatusOverrides(prev => ({ ...prev, [rec.id]: 'applying' }));

    try {
      const response = await socialCampaignService.ApplyOffsiteRecommendation({
        recommendationId: rec.id,
      });

      const status = response?.data?.applyOffsiteRecommendation?.status ?? null;
      const isFailed = !response || status?.toUpperCase().includes('FAILED');

      if (isFailed) {
        setRecStatusOverrides(prev => ({ ...prev, [rec.id]: 'failed' }));
        showAlert({
          title: `Failed to apply "${rec.title}".`,
          variant: 'danger',
          autoCloseDuration: 5000,
        });
        return;
      }

      setRecStatusOverrides(prev => {
        const next = { ...prev };
        delete next[rec.id];
        return next;
      });
      showAlert({
        title: `Applied "${rec.title}" — pacing updates within 48h.`,
        variant: 'success',
        autoCloseDuration: 5000,
      });
      setSelectedIds(prev => prev.filter(x => x !== rec.rowKey));
      await Promise.all([mutateOptimisations(), mutateAllOptimisations()]);
    } catch {
      setRecStatusOverrides(prev => ({ ...prev, [rec.id]: 'failed' }));
      showAlert({
        title: `Failed to apply "${rec.title}".`,
        variant: 'danger',
        autoCloseDuration: 5000,
      });
    } finally {
      setApplyingId(null);
    }
  };

  const handleApplyAllLowRisk = async () => {
    if (!lowRiskPendingRecs.length) {
      return;
    }

    for (const rec of lowRiskPendingRecs) {
      await applyRecommendation(rec);
    }
    showAlert({
      title: `Applied ${lowRiskPendingRecs.length} low-risk recommendation${lowRiskPendingRecs.length > 1 ? 's' : ''}.`,
      variant: 'success',
      autoCloseDuration: 5000,
    });
  };

  const executeBulkApply = async () => {
    setBulkApplying(true);
    const rowKeys = [...selectedIds];
    for (const rowKey of rowKeys) {
      const rec = findRecommendationByRowKey(rowKey, groups, campaignGroups);
      if (rec) await applyRecommendation(rec);
    }
    setBulkApplying(false);
    setSelectedIds([]);
  };

  const handleBulkApply = () => {
    if (selectedIds.length > 1) {
      showDialog({
        title: 'Apply these recommendations?',
        description: (
          <Typography>
            You are about to apply <strong>{selectedIds.length}</strong> recommendations. Changes will take effect
            within ~48 hours.
          </Typography>
        ),
        variant: 'info',
        onClose: closeDialog,
        confirmButtonProps: {
          label: 'Yes, Apply',
          onClick: () => {
            closeDialog();
            executeBulkApply();
          },
        },
        rejectButtonProps: {
          label: 'Cancel',
          onClick: closeDialog,
        },
      });
      return;
    }
    executeBulkApply();
  };

  const handleAutopilotToggle = async () => {
    const next = !autopilot;
    setAutopilot(next);
    if (campaign?.id) {
      await socialCampaignService.UpdateOffsiteOptimisationCampaignSettings({
        campaignId: Number(campaign.id),
        settings: {
          mode: next ? Mode.AutoApply : Mode.RecommendationOnly,
          allowCrossChannelMoves: offsiteCampaignsSettings?.allowCrossChannelMoves ?? false,
          allowBudgetReallocation: offsiteCampaignsSettings?.allowBudgetReallocation ?? false,
        },
      });
      await mutateSettings();
    }
    if (next) {
      const recs = getLowRiskPendingAutoRecs(effectiveAllGroups, effectiveAllCampaignGroups);
      showAlert({
        title: recs.length
          ? `Auto-pilot on — applying ${recs.length} low-risk rec${recs.length > 1 ? 's' : ''}.`
          : 'Auto-pilot on — low-risk recs will apply automatically.',
        variant: 'success',
        autoCloseDuration: 5000,
      });
      for (const rec of recs) {
        await applyRecommendation(rec);
      }
    } else {
      showAlert({
        title: 'Auto-pilot off.',
        variant: 'info',
        autoCloseDuration: 5000,
      });
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.header_left}>
          <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
            Optimisations
          </Typography>
          <div className={styles.header_subtitle}>
            <span style={{ fontSize: 13, color: carterColors['text-600'] }}>
              <strong style={{ color: carterColors['text-900'] }}>{pendingCount}</strong>
              {` open recommendation${pendingCount !== 1 ? 's' : ''} across `}
              <strong style={{ color: carterColors['text-900'] }}>{itemsWithOpen}</strong>
              {` ad item${itemsWithOpen !== 1 ? 's' : ''}`}
            </span>
          </div>
        </div>
        <div className={styles.header_actions}>
          <AutoApplyToggle enabled={autopilot} onChange={handleAutopilotToggle} />
          <Button
            label="Apply all low-risk"
            size="small"
            variant="secondary"
            disabled={!lowRiskPendingRecs.length || bulkApplying || applyingId !== null}
            icon={<Zap size={14} color={carterColors['brand-500']} />}
            onClick={handleApplyAllLowRisk}
          />
        </div>
      </div>

      {autopilot && (
        <div className={styles.autopilot_banner}>
          <Sparkles size={15} color={carterColors['brand-400']} />
          <Typography variant="caption-medium" color={carterColors['brand-700']}>
            Auto-pilot is on. Carter applies low-risk recommendations automatically. Critical and medium-risk changes
            still wait for your approval.
          </Typography>
        </div>
      )}

      <InfoBanner />
      <MetricStrip cards={metricCards} activeMetric={metricFilter} onMetric={setMetricFilter} />

      <OptimisationsFilters
        statusFilter={statusFilter}
        severityFilter={severityFilter}
        channelFilter={channelFilter}
        statusCounts={statusCounts}
        sevCounts={sevCounts}
        budgetPacingChannels={budgetPacingChannels}
        selectedCount={selectedIds.length}
        bulkApplying={bulkApplying}
        onStatusChange={setStatusFilter}
        onSeverityChange={setSeverityFilter}
        onChannelChange={setChannelFilter}
        onBulkApply={handleBulkApply}
        onClearSelection={() => setSelectedIds([])}
      />

      <div className={styles.groups_section}>
        {isLoading && (
          <div className={styles.loading_container}>
            <Skeleton variant="rectangular" height={120} animation="wave" />
            <Skeleton variant="rectangular" height={120} animation="wave" />
          </div>
        )}

        {!isLoading && isEmpty && (
          <div className={styles.empty_filters}>
            <CheckCircle2 size={28} color={carterColors['green-500']} />
            <Typography variant="body-semibold" color={carterColors['text-700']}>
              Nothing matches these filters
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-500']}>
              Try clearing a filter to see more recommendations.
            </Typography>
          </div>
        )}

        {!isLoading &&
          filteredCampaignGroups.map(({ group, visibleRecs }) => (
            <CampaignLevelGroup
              key={group.id}
              dspCampaignName={group.dspCampaignName}
              campaignName={campaign?.name ?? undefined}
              visibleRecs={visibleRecs}
              budget={
                isMockCampaignGroup(group.id)
                  ? MOCK_CAMPAIGN_BUDGET_SUMMARY
                  : buildCampaignBudgetSummary(effectiveGroups, group.id, group.id)
              }
              expandedIds={expandedIds}
              selectedIds={selectedIds}
              applyingId={applyingId}
              recStatusOverrides={recStatusOverrides}
              onToggleExpand={toggleExpand}
              onToggleSelect={toggleSelect}
              onApply={applyRecommendation}
              onRetry={applyRecommendation}
              onUndo={handleUndo}
            />
          ))}

        {!isLoading &&
          filteredGroups.map(({ group, visibleRecs }) => (
            <AdItemGroup
              key={group.id}
              group={group}
              campaign={campaign}
              visibleRecs={visibleRecs}
              expandedIds={expandedIds}
              selectedIds={selectedIds}
              applyingId={applyingId}
              recStatusOverrides={recStatusOverrides}
              budgetPacingChannels={budgetPacingChannels}
              onToggleExpand={toggleExpand}
              onToggleSelect={toggleSelect}
              onApply={applyRecommendation}
              onRetry={applyRecommendation}
              onUndo={handleUndo}
            />
          ))}
      </div>
    </div>
  );
};

export default CampaignOptimisationsTab;
