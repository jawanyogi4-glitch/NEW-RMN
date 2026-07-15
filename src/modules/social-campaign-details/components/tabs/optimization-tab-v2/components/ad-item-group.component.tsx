import React from 'react';
import { CheckCircle2, Layers, OctagonAlert } from 'lucide-react';
import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import { UnifiedCampaign } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { LabelToolTip } from '@/components/tooltip';
import {
  getAdItemHeadlineDisplay,
  RecStatus,
  resolveChannelLogoUrl,
  ctrToPercentPoints,
  ViewAdItemGroup,
  ViewRecommendation,
  BudgetPacingChannel,
} from '../helpers/campaign-optimisations.helper';
import styles from '../styles/campaign-optimisations-tab.module.scss';
import RecommendationRow from './recommendation-row.component';

interface AdItemGroupProps {
  group: ViewAdItemGroup;
  campaign?: UnifiedCampaign;
  visibleRecs: ViewRecommendation[];
  expandedIds: string[];
  selectedIds: string[];
  applyingId: string | null;
  recStatusOverrides: Record<string, RecStatus>;
  budgetPacingChannels: BudgetPacingChannel[];
  onToggleExpand: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onApply: (rec: ViewRecommendation) => void;
  onRetry: (rec: ViewRecommendation) => void;
  onUndo: (rec: ViewRecommendation) => void;
}

const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className={styles.stat_block}>
    <div className={styles.stat_label}>{label}</div>
    <Typography variant="body-semibold" color={carterColors['text-900']}>
      {value}
    </Typography>
  </div>
);

const AdItemGroup = ({
  group,
  campaign,
  visibleRecs,
  expandedIds,
  selectedIds,
  applyingId,
  recStatusOverrides,
  budgetPacingChannels,
  onToggleExpand,
  onToggleSelect,
  onApply,
  onRetry,
  onUndo,
}: AdItemGroupProps) => {
  const attention = group.state === 'attention';
  const headlineDisplay = getAdItemHeadlineDisplay(group);
  const openCount = visibleRecs.filter(r => {
    const status = recStatusOverrides[r.id] ?? r.status;
    return status === 'pending' || status === 'failed';
  }).length;

  const getRecStatus = (rec: ViewRecommendation): RecStatus => recStatusOverrides[rec.id] ?? rec.status;

  const channelLogoUrl =
    group.channelLogoUrl ?? resolveChannelLogoUrl(group.channelCode, campaign, budgetPacingChannels);

  return (
    <div className={styles.ad_item_group}>
      <div className={`${styles.ad_item_header}${visibleRecs.length === 0 ? ` ${styles.ad_item_header_no_recs}` : ''}`}>
        {channelLogoUrl ? (
          <img src={channelLogoUrl} alt={group.channelCode} className={styles.channel_logo} />
        ) : (
          <StatusChip label={group.channelCode?.slice(0, 2) ?? '--'} variant="completed" />
        )}
        <div className={styles.ad_item_header_main}>
          {group.dspCampaignName && (
            <div className={styles.campaign_label}>
              <Layers size={11} color={carterColors['text-500']} />
              <LabelToolTip
                label={group.dspCampaignName}
                trimLength={50}
                labelClassName={styles.ad_item_campaign_name}
              />
            </div>
          )}
          <div className={styles.ad_item_title_row}>
            <LabelToolTip label={group.name} trimLength={50} labelClassName={styles.ad_item_name} />
            <StatusChip label="Ad Item" variant="completed" />
          </div>
          <Typography variant="caption-medium" color={carterColors[headlineDisplay.colorKey]} trimLength={80}>
            {headlineDisplay.text}
          </Typography>
        </div>
        <div className={styles.ad_item_stats}>
          <Stat
            label="Spend"
            value={<NumericHelper value={group.spend ?? 0} config={{ trimTo: 2 }} mode="currency" />}
          />
          <Stat label="CPC" value={<NumericHelper value={group.cpc ?? 0} config={{ trimTo: 2 }} mode="currency" />} />
          <Stat
            label="CTR"
            value={<NumericHelper value={ctrToPercentPoints(group.ctr)} config={{ trimTo: 2 }} mode="percentage" />}
          />
          <Stat label="ROAS" value={<NumericHelper value={group.roas ?? 0} config={{ trimTo: 2 }} />} />
          {attention ? (
            <span className={styles.to_review_badge}>
              <OctagonAlert size={13} color={carterColors['red-500']} />
              <Typography variant="caption-semibold" color={carterColors['red-700']}>
                {openCount} to review
              </Typography>
            </span>
          ) : (
            <span className={styles.on_target_badge}>
              <CheckCircle2 size={13} color={carterColors['green-500']} />
              <Typography variant="caption-semibold" color={carterColors['green-700']}>
                On target
              </Typography>
            </span>
          )}
        </div>
      </div>

      {visibleRecs.length > 0 && (
        <div className={styles.recs_list}>
          {visibleRecs.map(rec => (
            <RecommendationRow
              key={rec.rowKey}
              rec={rec}
              status={getRecStatus(rec)}
              expanded={expandedIds.includes(rec.rowKey)}
              selected={selectedIds.includes(rec.rowKey)}
              isApplying={applyingId === rec.rowKey}
              onToggleExpand={() => onToggleExpand(rec.rowKey)}
              onToggleSelect={() => onToggleSelect(rec.rowKey)}
              onApply={() => onApply(rec)}
              onRetry={() => onRetry(rec)}
              onUndo={() => onUndo(rec)}
            />
          ))}
        </div>
      )}

      {visibleRecs.length === 0 && group.state === 'performing' && (
        <div className={styles.performing_empty}>
          <CheckCircle2 size={16} color={carterColors['green-500']} />
          <Typography variant="body-medium" color={carterColors['text-500']}>
            No optimisations needed — metrics are meeting or beating benchmarks.
          </Typography>
        </div>
      )}
    </div>
  );
};

export default AdItemGroup;
