import React from 'react';
import { Layers, OctagonAlert } from 'lucide-react';
import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { LabelToolTip } from '@/components/tooltip';
import {
  CampaignBudgetSummary,
  isOpenRec,
  RecStatus,
  ViewRecommendation,
} from '../helpers/campaign-optimisations.helper';
import styles from '../styles/campaign-optimisations-tab.module.scss';
import RecommendationRow from './recommendation-row.component';

interface CampaignLevelGroupProps {
  dspCampaignName: string;
  campaignName?: string;
  visibleRecs: ViewRecommendation[];
  budget: CampaignBudgetSummary;
  expandedIds: string[];
  selectedIds: string[];
  applyingId: string | null;
  recStatusOverrides: Record<string, RecStatus>;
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

const CampaignLevelGroup = ({
  dspCampaignName,
  campaignName,
  visibleRecs,
  budget,
  expandedIds,
  selectedIds,
  applyingId,
  recStatusOverrides,
  onToggleExpand,
  onToggleSelect,
  onApply,
  onRetry,
  onUndo,
}: CampaignLevelGroupProps) => {
  const getRecStatus = (rec: ViewRecommendation): RecStatus => recStatusOverrides[rec.id] ?? rec.status;

  const openCount = visibleRecs.filter(rec => isOpenRec(getRecStatus(rec))).length;
  const displayName = dspCampaignName || campaignName || '';

  return (
    <div className={styles.campaign_level_group}>
      <div className={styles.campaign_level_header}>
        <div className={styles.campaign_level_icon}>
          <Layers size={16} color={carterColors['brand-500']} />
        </div>
        <div className={styles.campaign_level_header_main}>
          <div className={styles.campaign_level_title_row}>
            <LabelToolTip label={displayName} trimLength={60} labelClassName={styles.campaign_level_name} />
            <StatusChip label="Campaign-level" variant="completed" />
          </div>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            Changes that apply across every channel and ad item
          </Typography>
        </div>
        <div className={styles.campaign_level_stats}>
          <Stat
            label="Budget"
            value={<NumericHelper value={budget.budget ?? 0} config={{ trimTo: 2 }} mode="currency" />}
          />
          <Stat
            label="Spent"
            value={<NumericHelper value={budget.spent ?? 0} config={{ trimTo: 2 }} mode="currency" />}
          />
          <Stat
            label="Left"
            value={<NumericHelper value={budget.left ?? 0} config={{ trimTo: 2 }} mode="currency" />}
          />
          {openCount > 0 && (
            <span className={styles.to_review_badge}>
              <OctagonAlert size={13} color={carterColors['red-500']} />
              <Typography variant="caption-semibold" color={carterColors['red-700']}>
                {openCount} to review
              </Typography>
            </span>
          )}
        </div>
      </div>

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
    </div>
  );
};

export default CampaignLevelGroup;
