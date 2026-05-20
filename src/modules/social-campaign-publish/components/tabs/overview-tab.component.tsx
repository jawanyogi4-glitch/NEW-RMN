import { FC } from 'react';
import { HierarchicalMediaPlanSaveResult } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { BudgetSummaryCards } from '../overview/budget-summary-cards.component';
import { PrePublishChecklist } from '../overview/pre-publish-checklist.component';
import { BudgetSummary, PrePublishCheck } from '../../helpers/media-plan-types';
import MediaPlanBudgetSection from '../media-plan-budget-section.component';
import styles from '../../styles/overview-tab.module.scss';

interface OverviewTabProps {
  budgetSummary: BudgetSummary;
  prePublishChecks: PrePublishCheck[];
  mediaPlan?: HierarchicalMediaPlanSaveResult;
  mediaPlanRefetch: () => void;
  onBudgetUpdate?: () => void;
}

export const OverviewTab: FC<OverviewTabProps> = ({
  budgetSummary,
  prePublishChecks,
  mediaPlan,
  mediaPlanRefetch,
  onBudgetUpdate,
}) => {
  return (
    <div className={styles.container}>
      <section className={styles.section}>
        <div className={styles.sectionTitle}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Campaign Budget Summary
          </Typography>
        </div>
        <BudgetSummaryCards budgetSummary={budgetSummary} />
      </section>

      <section className={styles.section}>
        <MediaPlanBudgetSection
          mediaPlan={mediaPlan}
          mediaPlanRefetch={mediaPlanRefetch}
          onBudgetUpdate={onBudgetUpdate}
        />
      </section>

      <section className={styles.section}>
        <PrePublishChecklist checks={prePublishChecks} readyScore={budgetSummary.readyScore} />
      </section>
    </div>
  );
};
