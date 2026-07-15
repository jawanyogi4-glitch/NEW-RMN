export type BudgetStats = {
  totalToReallocate: number;
  estNetRevenueGain: number;
  avgRoasUplift: number;
};

export type BudgetTransferPanelData = {
  name: string;
  statusLabel: string;
  statusVariant: string;
  roas: string;
  metricLabel: string;
  metricValue: string;
};

export type BudgetMove = {
  id: string;
  chipLabel: string;
  description: string;
  from: BudgetTransferPanelData;
  to: BudgetTransferPanelData;
};
