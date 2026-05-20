import { FC } from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { numericHelper } from '@/common/helpers';
import { budgetDivideByHundred } from '@/common/social.helper';
import { BudgetSummary } from '../../helpers/media-plan-types';
import styles from '../../styles/budget-summary-cards.module.scss';

interface BudgetSummaryCardsProps {
  budgetSummary: BudgetSummary;
}

export const BudgetSummaryCards: FC<BudgetSummaryCardsProps> = ({ budgetSummary }) => {
  const { totalBudget, dspCampaigns, adItems, creatives, durationDays, readyScore } = budgetSummary;

  const cards = [
    {
      label: 'Total Budget',
      value: numericHelper(budgetDivideByHundred(totalBudget), { append: '$', includeZero: true }) || '$0',
    },
    { label: 'DSP Campaigns', value: String(dspCampaigns) },
    { label: 'Ad Items', value: String(adItems) },
    { label: 'Creatives', value: String(creatives) },
    { label: 'Duration (Days)', value: durationDays > 0 ? `${durationDays}` : '—' },
    { label: 'Ready Score', value: `${readyScore}%` },
  ];

  return (
    <div className={styles.grid}>
      {cards.map(({ label, value }) => (
        <div key={label} className={styles.card}>
          <Typography variant="caption-semibold" color={carterColors['text-600']}>
            {label}
          </Typography>
          <Typography
            variant="h3-semibold"
            color={label === 'Ready Score' ? carterColors['green-500'] : carterColors['text-900']}
          >
            {value}
          </Typography>
        </div>
      ))}
    </div>
  );
};
