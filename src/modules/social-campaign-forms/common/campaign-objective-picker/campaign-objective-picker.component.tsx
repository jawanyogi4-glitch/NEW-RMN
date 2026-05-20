import { useMemo } from 'react';
import { carterColors, CarterRadio, Typography } from 'shyftlabs-dsl';
import { FindOffsiteCampaignConfigQuery } from 'types';
import {
  CAMPAIGN_OBJECTIVES,
  CampaignObjective,
  CampaignObjectiveOption,
  CampaignObjectiveLogoKey,
} from '../../helpers/campaign-objectives.config';
import CampaignObjectiveIcon from './campaign-objective-icon.component';
import styles from './campaign-objective-picker.module.scss';

interface ICampaignObjectivePicker {
  disabled?: boolean;
  selected?: CampaignObjective;
  handleObjectiveSelect?: (objective: CampaignObjective) => void;
  campaignConfig?: FindOffsiteCampaignConfigQuery['findOffsiteCampaignConfig']['fields'];
  isLoading?: boolean;
}

const CampaignObjectivePicker: React.FC<ICampaignObjectivePicker> = props => {
  const { disabled, selected, handleObjectiveSelect, campaignConfig, isLoading } = props;

  const objectives = useMemo(() => {
    if (!campaignConfig) {
      return CAMPAIGN_OBJECTIVES;
    }

    const objectiveField = campaignConfig.find(field => field.field === 'campaign_objective');

    if (!objectiveField?.values) {
      return CAMPAIGN_OBJECTIVES;
    }

    return objectiveField.values.map(
      (value): CampaignObjectiveOption => ({
        name: value.name,
        value: value.value as CampaignObjective,
        isEnabled: true,
        logoKey: (value.metadata?.iconId || 'awareness') as CampaignObjectiveLogoKey,
        supportedBidStrategyGoals: value.metadata?.tags || [],
        content: value.metadata?.info || '',
      }),
    );
  }, [campaignConfig]);

  if (isLoading) {
    return (
      <div className={styles.container}>
        <Typography>Loading objectives...</Typography>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {objectives.map(objective => {
        const isOptionDisabled = disabled || !objective.isEnabled;
        return (
          <button
            key={objective.value}
            className={styles.card}
            type="button"
            data-enabled={!isOptionDisabled}
            data-checked={objective.value === selected}
            onClick={() => {
              if (!isOptionDisabled) {
                handleObjectiveSelect?.(objective.value);
              }
            }}
            disabled={isOptionDisabled}
          >
            <div className={styles.card_inner}>
              <div className={styles.card_main}>
                <div className={styles.radio_wrapper}>
                  <CarterRadio
                    label={objective.name}
                    disabled={isOptionDisabled}
                    checked={objective.value === selected}
                  />
                </div>
                <div className={styles.description}>
                  <Typography variant="caption-medium" color={carterColors['text-700']}>
                    {objective.content}
                  </Typography>
                </div>
              </div>
              <div className={styles.icon_wrap}>
                <CampaignObjectiveIcon logoKey={objective.logoKey} size={24} className={styles.decor_icon} />
              </div>
            </div>
            <div className={styles.chips_row}>
              {objective.supportedBidStrategyGoals.map(chip => (
                <span key={chip} className={styles.chip}>
                  {chip}
                </span>
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default CampaignObjectivePicker;
