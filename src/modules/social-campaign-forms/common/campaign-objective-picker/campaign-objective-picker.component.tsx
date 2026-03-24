import { CampaignObjective } from 'types';
import { useMemo } from 'react';
import { carterColors, CarterRadio, Typography } from 'shyftlabs-dsl';
import { CAMPAIGN_OBJECTIVE } from '../../helpers/constants';
import styles from './campaign-objective-picker.module.scss';

interface ICampaignObjectivePicker {
  disabled?: boolean;
  selected?: CampaignObjective;
  handleObjectiveSelect?: (objective: CampaignObjective) => void;
}

const CampaignObjectivePicker: React.FC<ICampaignObjectivePicker> = props => {
  const { disabled, selected, handleObjectiveSelect } = props;

  const campaignObjectiveOptions = useMemo(() => {
    return CAMPAIGN_OBJECTIVE;
  }, []);

  return (
    <div className={styles.container}>
      {campaignObjectiveOptions.map(objective => (
        <button
          key={objective.value}
          className={styles.card}
          type="button"
          onClick={() => handleObjectiveSelect?.(objective.value)}
          disabled={disabled}
        >
          <div className={styles.radio_wrapper}>
            <CarterRadio
              label={objective.label}
              disabled={disabled}
              checked={objective.value === selected}
              onChange={() => handleObjectiveSelect?.(objective.value)}
            />
          </div>
          {objective.image}
          <Typography variant="caption-medium" color={carterColors['text-700']} textAlign="center">
            {objective.content}
          </Typography>
        </button>
      ))}
    </div>
  );
};

export default CampaignObjectivePicker;
