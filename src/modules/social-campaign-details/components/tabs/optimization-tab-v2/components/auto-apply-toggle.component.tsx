import React from 'react';
import { Sparkles } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from '../styles/campaign-optimisations-tab.module.scss';

interface AutoApplyToggleProps {
  enabled: boolean;
  onChange: () => void;
}

const AutoApplyToggle = ({ enabled, onChange }: AutoApplyToggleProps) => {
  return (
    <div className={styles.autopilot_box} data-active={enabled}>
      <Sparkles size={15} color={carterColors['brand-400']} />
      <label className={styles.auto_apply_toggle}>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          Auto-apply low-risk
        </Typography>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Auto-apply low-risk"
          className={styles.auto_apply_track}
          data-on={enabled}
          onClick={onChange}
        >
          <span className={styles.auto_apply_knob} />
        </button>
      </label>
    </div>
  );
};

export default AutoApplyToggle;
