import useSWR from 'swr';
import { MOCK_BUDGET_MOVES, MOCK_BUDGET_STATS } from './budget-tab.mock';
import { BudgetMove, BudgetStats } from './budget-tab.types';

interface UseBudgetTabParams {
  socialCampaignId?: string;
  selectedChannel?: string;
  campaignStartDate?: string;
  campaignEndDate?: string;
}

const DEFAULT_STATS: BudgetStats = { totalToReallocate: 0, estNetRevenueGain: 0, avgRoasUplift: 0 };

const useBudgetTab = ({ socialCampaignId, selectedChannel, campaignStartDate, campaignEndDate }: UseBudgetTabParams) => {
  const { data, isLoading, isValidating } = useSWR(
    { key: 'budget-tab-data', socialCampaignId, selectedChannel, campaignStartDate, campaignEndDate },
    (_payload): Promise<{ stats: BudgetStats; moves: BudgetMove[] }> => {
      // TODO: replace with real service call when API endpoint is available
      return Promise.resolve({ stats: MOCK_BUDGET_STATS, moves: MOCK_BUDGET_MOVES });
    },
  );

  return {
    budgetStats: data?.stats ?? DEFAULT_STATS,
    budgetMoves: data?.moves ?? [],
    isLoading: isLoading || isValidating,
  };
};

export default useBudgetTab;
