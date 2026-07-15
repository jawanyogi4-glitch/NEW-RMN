import React from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { MetricStripCard } from '../helpers/campaign-optimisations.helper';
import styles from '../styles/campaign-optimisations-tab.module.scss';

interface MetricStripProps {
  cards: MetricStripCard[];
  activeMetric: string | null;
  onMetric: (metric: string | null) => void;
}

const MetricStrip = ({ cards, activeMetric, onMetric }: MetricStripProps) => {
  if (cards.length === 0) return null;

  return (
    <div>
      <div className={styles.metric_strip_header}>
        <Typography variant="caption-semibold" color={carterColors['text-600']}>
          Campaign performance vs placement benchmarks
        </Typography>
        {activeMetric && (
          <button type="button" className={styles.clear_metric_btn} onClick={() => onMetric(null)}>
            <X size={13} />
            Clear metric filter
          </button>
        )}
      </div>
      <div className={styles.metric_strip_row}>
        {cards.map(card => {
          const bad = !card.onTarget;
          const accentKey = bad ? 'red-700' : 'green-700';
          const barAccentKey = bad ? 'red-500' : 'green-500';
          const accent = carterColors[accentKey];
          const barAccent = carterColors[barAccentKey];
          const displayPct = Math.abs(card.offPct);
          const fill = card.onTarget
            ? Math.max(6, Math.min(displayPct, 100))
            : Math.max(6, 100 - Math.min(displayPct, 100));
          const Arrow = bad ? ArrowDown : ArrowUp;
          const statusLabel = card.onTarget
            ? card.higherIsBetter
              ? 'above target'
              : 'On Target'
            : card.higherIsBetter
            ? 'off target'
            : 'Above Target';

          return (
            <button
              key={card.id}
              type="button"
              className={styles.metric_card}
              data-active={activeMetric === card.id}
              data-dimmed={!!activeMetric && activeMetric !== card.id}
              onClick={() => onMetric(activeMetric === card.id ? null : card.id)}
            >
              <div className={styles.metric_card_header}>
                <Typography variant="caption-bold" color={carterColors['text-600']}>
                  {card.label}
                </Typography>
                {!(card.onTarget && !card.higherIsBetter) && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: accent }}>
                    <Arrow size={12} color={accent} />
                    <Typography variant="caption-bold" color={accent}>
                      {displayPct}%
                    </Typography>
                  </span>
                )}
              </div>
              <div className={styles.metric_card_values}>
                <Typography variant="h3-semibold" color={carterColors['text-900']}>
                  {card.value}
                </Typography>
                <Typography variant="caption-medium" color={carterColors['text-500']}>
                  target {card.targetLabel}
                </Typography>
              </div>
              <div className={styles.metric_track}>
                <div className={styles.metric_track_bar}>
                  <div className={styles.metric_fill} style={{ width: `${fill}%`, background: barAccent }} />
                </div>
                <span className={styles.metric_track_status}>
                  <Typography variant="caption-semibold" color={accent}>
                    {card.onTarget && !card.higherIsBetter ? statusLabel : `${displayPct}% · ${statusLabel}`}
                  </Typography>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MetricStrip;
