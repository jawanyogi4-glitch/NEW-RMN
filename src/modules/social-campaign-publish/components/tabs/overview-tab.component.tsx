import { FC } from 'react';
import { HierarchicalMediaPlanSaveResult } from 'types';
import { Callout } from 'carter-dsl';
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
    <>
      <Callout
        title="Some details in your Media Plan may look slightly different from what you originally entered. This is
              because our system automatically aligns your inputs with the requirements of each advertising platform to
              ensure your campaigns run smoothly and perform as intended. You may also notice additional fields that
              weren’t visible during campaign setup. These represent the exact values and configurations that will be
              passed to each platform. In other words, the Media Plan shows you the final deployment-ready details so
              you can review everything before publishing."
      />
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
    </>
  );
};
