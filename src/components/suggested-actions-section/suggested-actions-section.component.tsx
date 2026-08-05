import { Button, carterColors, Chip, Typography } from 'shyftlabs-dsl';
import { Sparkles } from 'lucide-react';
import { CtaScenarioResponse, UnifiedAdItemScenario, UnifiedCampaignScenario } from 'types';
import { InfoIcon } from '@/lib/icons';
import styles from './suggested-actions-section.module.scss';

type ScenarioType = UnifiedCampaignScenario | UnifiedAdItemScenario | CtaScenarioResponse;

type SuggestedActionsSectionProps<T extends ScenarioType> = {
  scenarios?: Array<T> | null;
  getCtaHandler: (scenario: T['scenario']) => (() => void) | undefined;
};

const SuggestedActionsSection = <T extends ScenarioType>({
  scenarios,
  getCtaHandler,
}: SuggestedActionsSectionProps<T>) => {
  const actionableScenarios = (scenarios ?? []).filter((scenario): scenario is T => !!scenario?.message);

  if (!actionableScenarios.length) {
    return null;
  }

  return (
    <section className={styles.container}>
      <div className={styles.header}>
        <div className={styles.title_row}>
          <div className={styles.sparkle_icon}>
            <Sparkles size={16} color={carterColors['brand-500']} />
          </div>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Suggested Actions
          </Typography>
          <Chip disabled label={String(actionableScenarios.length)} />
        </div>
        <Typography variant="caption-regular" color={carterColors['text-500']}>
          Complete these steps to keep your campaign on track
        </Typography>
      </div>
      <div className={styles.actions_list}>
        {actionableScenarios.map((scenario, index) => {
          const onClick = getCtaHandler(scenario.scenario);

          return (
            <div key={`${scenario.scenario}-${index}`} className={styles.action_item}>
              <div className={styles.icon}>
                <InfoIcon />
              </div>
              <div className={styles.content}>
                <Typography variant="body-regular" color={carterColors['text-700']}>
                  {scenario.message}
                </Typography>
              </div>
              {scenario.cta && onClick ? (
                <div className={styles.cta}>
                  <Button label={scenario.cta} variant="primary" size="small" onClick={onClick} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default SuggestedActionsSection;
