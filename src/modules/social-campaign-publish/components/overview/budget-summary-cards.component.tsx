import { FC } from 'react';
import { CircleCheck, Clock, DollarSignIcon, Images, Layers, Megaphone } from 'lucide-react';
import { Card, carterColors, MetricCard } from 'carter-dsl';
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
      icon: <DollarSignIcon />,
      variant: 'success',
    },
    {
      label: 'DSP Campaigns',
      value: String(dspCampaigns),
      icon: <Megaphone />,
      variant: 'danger',
    },
    {
      label: 'Ad Items',
      value: String(adItems),
      icon: <Layers />,
      variant: 'warning',
    },
    {
      label: 'Creatives',
      value: String(creatives),
      icon: <Images />,
      variant: 'info',
    },
    {
      label: 'Duration (Days)',
      value: durationDays > 0 ? `${durationDays}` : '—',
      icon: <Clock />,
      variant: 'danger',
    },
    {
      label: 'Ready Score',
      value: `${readyScore}%`,
      icon: <CircleCheck color={carterColors['brand-900']} />,
      variant: 'success',
    },
  ];

  return (
    <Card className={styles.grid}>
      {cards.map(({ label, value, icon, variant }) => (
        <MetricCard
          label={label}
          value={value}
          icon={icon}
          variant={variant as 'success' | 'danger' | 'warning' | 'info'}
        />
      ))}
    </Card>
  );
};
