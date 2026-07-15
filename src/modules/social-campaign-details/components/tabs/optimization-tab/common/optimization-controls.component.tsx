import { carterColors, Typography } from 'shyftlabs-dsl';
import { Mode } from 'types';
import styles from '../tabs/recommendations-tab/recommendations-tab.module.scss';
import StatusButton from './status-button.component';

export type OptimizationControlsState = {
  auto: string | null;
  channel: boolean | null;
  unified: boolean | null;
};

interface IOptimizationControlsProps {
  state: OptimizationControlsState;
  onToggle: (key: keyof OptimizationControlsState) => void;
}

const OptimizationControls = ({ state, onToggle }: IOptimizationControlsProps) => {
  return (
    <div className={styles.controls_wrapper}>
      <Typography variant="body-semibold" color={carterColors['text-500']}>
        Optimization Hub
      </Typography>
      <div className={styles.actions_container}>
        <StatusButton
          label="Auto-Update recommendations"
          isChecked={state.auto === Mode.AutoApply}
          onClick={() => onToggle('auto')}
          badgeLabel="On"
          badgeColor={carterColors['brand-500']}
        />
        <StatusButton
          label="Restrict budget across channels"
          isChecked={state.channel ?? false}
          onClick={() => onToggle('channel')}
          badgeLabel="Locked"
          badgeColor={carterColors['yellow-700']}
        />
        <StatusButton
          label="Restrict budget across unified ad items"
          isChecked={state.unified ?? false}
          onClick={() => onToggle('unified')}
          badgeLabel="Locked"
          badgeColor={carterColors['yellow-700']}
        />
      </div>
    </div>
  );
};

export default OptimizationControls;
