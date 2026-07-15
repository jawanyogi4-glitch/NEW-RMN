import React from 'react';
import { Button, carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import { ArrowRight } from 'lucide-react';
import NoChangesPlaceholder from '../../common/no-changes-placeholder.component';
import styles from './budget-tab.module.scss';
import useBudgetTab from './use-budget-tab.hook';

interface IChannelBudgetTabProps {
  socialCampaignId?: string;
  selectedChannel?: string;
  campaignStartDate?: string;
  campaignEndDate?: string;
}

const ChannelBudgetTabComponent = ({
  socialCampaignId,
  selectedChannel,
  campaignStartDate,
  campaignEndDate,
}: IChannelBudgetTabProps) => {
  const { budgetStats, budgetMoves } = useBudgetTab({
    socialCampaignId,
    selectedChannel,
    campaignStartDate,
    campaignEndDate,
  });

  return (
    <div className={styles.channel_budget_wrapper}>
      <div className={styles.budget_container}>
        <div className={styles.budget_stat_card}>
          <Typography variant="caption-bold" color={carterColors['text-600']}>
            Total to Reallocate
          </Typography>
          <div className={styles.budget_stat_card_value}>
            <Typography variant="h1-semibold" color={carterColors['yellow-700']}>
              ${budgetStats.totalToReallocate}
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-400']}>
              across all moves
            </Typography>
          </div>
        </div>
        <div className={styles.budget_stat_card}>
          <Typography variant="caption-bold" color={carterColors['text-600']}>
            Est. Net Revenue Gain
          </Typography>
          <div className={styles.budget_stat_card_value}>
            <Typography variant="h1-semibold" color={carterColors['yellow-700']}>
              ${budgetStats.estNetRevenueGain}
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-400']}>
              projected
            </Typography>
          </div>
        </div>
        <div className={styles.budget_stat_card}>
          <Typography variant="caption-bold" color={carterColors['text-600']}>
            Avg ROAS Uplift
          </Typography>
          <div className={styles.budget_stat_card_value}>
            <Typography variant="h1-semibold" color={carterColors['yellow-700']}>
              {budgetStats.avgRoasUplift}x
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-400']}>
              on moved budget
            </Typography>
          </div>
        </div>
      </div>
      {budgetMoves.length !== 0 ? (
        <>
          {budgetMoves.map(move => (
            <div key={move.id} className={styles.budget_move_card}>
              <div className={styles.budget_move_card_header}>
                <div className={styles.budget_move_card_label}>
                  <StatusChip label={move.chipLabel} variant="completed" />
                  <Typography variant="body-medium" color={carterColors['text-900']}>
                    {move.description}
                  </Typography>
                </div>
                <Button label="Apply Changes" size="small" variant="tertiary" />
              </div>
              <div className={styles.budget_move_card_body}>
                <div className={styles.budget_transfer_panel}>
                  <div className={styles.budget_transfer_panel_header}>
                    <div className={styles.budget_transfer_panel_name}>
                      <Typography variant="body-semibold" color={carterColors['text-800']}>
                        {move.from.name}
                      </Typography>
                    </div>
                    <StatusChip label={move.from.statusLabel} variant={move.from.statusVariant as any} />
                  </div>
                  <div className={styles.budget_transfer_panel_metrics}>
                    <div className={styles.budget_transfer_metric}>
                      <Typography variant="caption-medium" color={carterColors['text-600']}>
                        ROAS:
                      </Typography>
                      <Typography variant="caption-bold" color={carterColors['red-500']}>
                        {move.from.roas}
                      </Typography>
                    </div>
                    <div className={styles.budget_transfer_metric}>
                      <Typography variant="caption-medium" color={carterColors['text-700']}>
                        {move.from.metricLabel}:
                      </Typography>
                      <Typography variant="caption-bold" color={carterColors['yellow-700']}>
                        {move.from.metricValue}
                      </Typography>
                    </div>
                  </div>
                </div>
                <ArrowRight color={carterColors['brand-400']} />
                <div className={styles.budget_transfer_panel}>
                  <div className={styles.budget_transfer_panel_header}>
                    <div className={styles.budget_transfer_panel_name}>
                      <Typography variant="body-semibold" color={carterColors['text-800']}>
                        {move.to.name}
                      </Typography>
                    </div>
                    <StatusChip label={move.to.statusLabel} variant={move.to.statusVariant as any} />
                  </div>
                  <div className={styles.budget_transfer_panel_metrics}>
                    <div className={styles.budget_transfer_metric}>
                      <Typography variant="caption-medium" color={carterColors['text-600']}>
                        ROAS:
                      </Typography>
                      <Typography variant="caption-bold" color={carterColors['red-500']}>
                        {move.to.roas}
                      </Typography>
                    </div>
                    <div className={styles.budget_transfer_metric}>
                      <Typography variant="caption-medium" color={carterColors['text-700']}>
                        {move.to.metricLabel}:
                      </Typography>
                      <Typography variant="caption-bold" color={carterColors['yellow-700']}>
                        {move.to.metricValue}
                      </Typography>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </>
      ) : (
        <NoChangesPlaceholder message="No reallocation opportunities detected at this time" withPadding />
      )}
    </div>
  );
};

export default ChannelBudgetTabComponent;
