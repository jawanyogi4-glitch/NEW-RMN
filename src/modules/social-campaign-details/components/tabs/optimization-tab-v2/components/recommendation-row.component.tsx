import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  OctagonAlert,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { Button, carterColors, StatusChip, Tooltip, Typography } from 'shyftlabs-dsl';
import {
  isAppliableRecommendation,
  isAutoExecutionType,
  RecStatus,
  RiskLevel,
  SeverityLevel,
  ViewRecommendation,
} from '../helpers/campaign-optimisations.helper';
import styles from '../styles/campaign-optimisations-tab.module.scss';

const RISK_DOT: Record<RiskLevel, string> = {
  Low: carterColors['green-500'],
  Medium: carterColors['yellow-500'],
  High: carterColors['red-500'],
};

const RISK_LABEL: Record<RiskLevel, string> = {
  Low: 'Safe to apply',
  Medium: 'Review recommended',
  High: 'High impact — review',
};

const SeverityIcon = ({ severity, status }: { severity: SeverityLevel; status: RecStatus }) => {
  if (status === 'applied') return <CheckCircle2 size={18} color={carterColors['green-500']} />;
  if (severity === 'critical') return <OctagonAlert size={18} color={carterColors['red-500']} />;
  if (severity === 'warning') return <AlertTriangle size={18} color={carterColors['yellow-500']} />;
  return <Info size={18} color={carterColors['brand-400']} />;
};

interface RecommendationRowProps {
  rec: ViewRecommendation;
  status: RecStatus;
  expanded: boolean;
  selected: boolean;
  isApplying: boolean;
  onToggleExpand: () => void;
  onToggleSelect: () => void;
  onApply: () => void;
  onRetry: () => void;
  onUndo: () => void;
}

const RecommendationRow = ({
  rec,
  status,
  expanded,
  selected,
  isApplying,
  onToggleExpand,
  onToggleSelect,
  onApply,
  onRetry,
  onUndo,
}: RecommendationRowProps) => {
  const isAuto = isAutoExecutionType(rec.executionType);
  const selectable = isAppliableRecommendation(rec, status);
  const failed = status === 'failed';
  const applied = status === 'applied';
  const applying = status === 'applying' || isApplying;
  const hasMultilineHowApplied = rec.howApplied.includes('\n');

  const renderAction = () => {
    if (applying && isAuto) {
      return (
        <Button
          label="Applying…"
          size="small"
          variant="primary"
          disabled
          icon={<Loader2 size={14} className="spin" />}
        />
      );
    }
    if (applied) {
      return (
        <div className={styles.rec_applied_actions}>
          <StatusChip label="Applied" variant="active" icon={<Check size={12} color={carterColors['green-700']} />} />
          {isAuto ? (
            <button type="button" className={styles.rec_undo_btn} onClick={onUndo}>
              Undo
            </button>
          ) : null}
        </div>
      );
    }
    if (!isAuto) {
      return null;
    }
    if (failed) {
      return (
        <Button
          label="Fix & retry"
          size="small"
          variant="primary"
          className={styles.rec_fix_retry_btn}
          icon={<RotateCcw size={14} color="#fff" />}
          onClick={onRetry}
        />
      );
    }
    if (rec.isBlocked) {
      return (
        <Tooltip title={rec.blockReason ?? 'This recommendation is blocked'}>
          <span>
            <Button label="Apply" size="small" variant="primary" disabled />
          </span>
        </Tooltip>
      );
    }
    return <Button label="Apply" size="small" variant="primary" onClick={onApply} />;
  };

  return (
    <div
      className={styles.rec_row}
      data-severity={rec.severity}
      data-selected={selected}
      data-failed={failed}
      data-applied={applied}
    >
      <div className={styles.rec_row_main}>
        <button
          type="button"
          className={styles.rec_checkbox}
          data-checked={selected ? 'true' : 'false'}
          data-hidden={!selectable ? 'true' : 'false'}
          onClick={selectable ? onToggleSelect : undefined}
          title={selectable ? 'Select' : ''}
        >
          {selected && <Check size={12} color="#fff" />}
        </button>

        <span style={{ display: 'inline-flex', flexShrink: 0 }}>
          <SeverityIcon severity={rec.severity} status={status} />
        </span>

        <div className={styles.rec_content} onClick={onToggleExpand} role="presentation">
          <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={80}>
            {rec.title}
          </Typography>
          <span className={styles.rec_problem}>
            <Typography
              variant="caption-medium"
              color={failed ? carterColors['red-700'] : carterColors['text-600']}
            >
              {rec.problem}
            </Typography>
          </span>
        </div>

        {!failed && rec.impactLabel && (
          <div className={styles.rec_impact} style={{ opacity: applied ? 0.6 : 1 }}>
            <div className={styles.rec_impact_value}>
              <TrendingUp size={14} color={carterColors['green-700']} />
              <Typography variant="body-bold" color={carterColors['green-700']}>
                {rec.impactLabel}
              </Typography>
            </div>
            {rec.projectedImpactLabel && (
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                {rec.projectedImpactLabel}
              </Typography>
            )}
          </div>
        )}

        <div className={styles.rec_actions}>
          {renderAction()}
          {selectable && (
            <span className={styles.risk_caption}>
              <span className={styles.risk_dot} style={{ background: RISK_DOT[rec.riskLevel] }} />
              {RISK_LABEL[rec.riskLevel]}
            </span>
          )}
        </div>

        <button
          type="button"
          className={styles.rec_expand_btn}
          data-expanded={expanded}
          onClick={onToggleExpand}
          title="How Carter applies this"
        >
          <ChevronDown size={16} />
        </button>
      </div>

      {expanded && (
        <div className={styles.rec_detail}>
          <div className={styles.applies_line}>
            <Typography variant="caption-semibold" color={carterColors['text-500']}>
              How Carter applies this
            </Typography>
          </div>
          <span className={hasMultilineHowApplied ? styles.rec_detail_multiline : undefined}>
            <Typography variant="caption-medium" color={carterColors['text-700']}>
              {rec.howApplied}
            </Typography>
          </span>
          <div className={styles.rec_detail_meta}>
            <span>
              Improves <b>{rec.impactMetric ?? rec.metric}</b>
            </span>
            <span className={styles.rec_detail_meta_sep} aria-hidden="true">
              ·
            </span>
            <span>
              <b>{RISK_LABEL[rec.riskLevel]}</b>
            </span>
            <span className={styles.rec_detail_meta_sep} aria-hidden="true">
              ·
            </span>
            <span>Updates within ~48h</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecommendationRow;
