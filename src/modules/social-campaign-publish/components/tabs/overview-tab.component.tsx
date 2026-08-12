import { FC } from 'react';
import { HierarchicalMediaPlanSaveResult } from 'types';
import { BudgetSummaryCards } from '../overview/budget-summary-cards.component';
import { PrePublishChecklist } from '../overview/pre-publish-checklist.component';
import { BudgetSummary, PrePublishCheck } from '../../helpers/media-plan-types';
import MediaPlanBudgetSection from '../media-plan-budget-section.component';
import styles from '../../styles/overview-tab.module.scss';
import MediaPlanEstimatedPerformanceSection from '../media-plan-estimated-performance-section.component';

interface OverviewTabProps {
  budgetSummary: BudgetSummary;
  prePublishChecks: PrePublishCheck[];
  mediaPlan?: HierarchicalMediaPlanSaveResult;
  mediaPlanRefetch: () => void;
  onBudgetUpdate?: () => void;
  unifiedCampaignId?: string;
}

export const OverviewTab: FC<OverviewTabProps> = ({
  budgetSummary,
  prePublishChecks,
  mediaPlan,
  mediaPlanRefetch,
  onBudgetUpdate,
  unifiedCampaignId,
}) => {
  return (
    <div className={styles.overview_container}>
      <BudgetSummaryCards budgetSummary={budgetSummary} />

      <MediaPlanBudgetSection
        mediaPlan={mediaPlan}
        mediaPlanRefetch={mediaPlanRefetch}
        onBudgetUpdate={onBudgetUpdate}
      />
      <MediaPlanEstimatedPerformanceSection unifiedCampaignId={unifiedCampaignId} />

      <PrePublishChecklist checks={prePublishChecks} readyScore={budgetSummary.readyScore} />
    </div>
  );
};
