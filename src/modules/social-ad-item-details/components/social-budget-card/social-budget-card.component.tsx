import { carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { AlertTriangleIcon } from '@/lib/icons';
import { getBudgetConsumptionWarning, numericHelper } from '@/common/helpers';
import styles from './social-budget-card.module.scss';
import CircularProgressGraph from './circular-progress-graph/circular-progress-graph.component';

type BudgetCardType = {
  title?: string;
  budget: Partial<Record<'adSpent' | 'totalBudget', number>>;
};

const SocialBudgetCard: React.FC<BudgetCardType> = props => {
  const { title, budget = {} } = props;
  const adSpent = Number(budget.adSpent ?? 0);
  const totalBudget = Number(budget.totalBudget ?? 0);
  const availableBudget = totalBudget - adSpent;
  const percentageSpend = ((adSpent * 100) / totalBudget || 0).toFixed(0) || 0;
  const budgetWarning = getBudgetConsumptionWarning({ name: 'budget-card', adSpent, totalBudget });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
      </div>
      <div className={styles.wallet_assigned}>
        <div className={styles.graph_container}>
          <CircularProgressGraph percent={percentageSpend} />
        </div>
        <div className={styles.info_container}>
          <div>
            <Typography variant="caption-medium" color={carterColors['text-600']}>
              Available Budget:
            </Typography>
            <div className={styles.available_item}>
              <Tooltip
                title={numericHelper(availableBudget, {
                  append: '$',
                  appendPosition: 'start',
                  forceTrim: true,
                  trimTo: 5,
                  includeZero: true,
                })}
              >
                <section>
                  <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
                    {numericHelper(availableBudget, {
                      append: '$',
                      appendPosition: 'start',
                      trimTo: 5,
                      shorten: true,
                      includeZero: true,
                    })}
                  </Typography>
                </section>
              </Tooltip>
              {!!budgetWarning && (
                <Tooltip title={budgetWarning} variant="warning">
                  <AlertTriangleIcon fill={carterColors['yellow-500']} color={carterColors.white} />
                </Tooltip>
              )}
            </div>
          </div>
          <Tooltip
            title={numericHelper(totalBudget as number, {
              append: '$',
              appendPosition: 'start',
              forceTrim: true,
              trimTo: 5,
            })}
          >
            <section>
              <Typography variant="body-semibold" color={carterColors['text-600']}>
                Total:{' '}
                {numericHelper(totalBudget as number, {
                  append: '$',
                  appendPosition: 'start',
                  trimTo: 5,
                  shorten: true,
                })}
              </Typography>
            </section>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

export default SocialBudgetCard;
