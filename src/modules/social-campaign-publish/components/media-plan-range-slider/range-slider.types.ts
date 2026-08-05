interface Segment {
  label: string;
  color: string;
  value: number;
  amount: number;
  key: string;
  dspCode?: string;
  logo?: string;
  floorBudgetCents: number;
}

export interface BudgetPieChartSliderProps {
  segments: Segment[];
  minBudgetMsg: string;
  onSave: (values: number[]) => void;
  onCancel: () => void;
}

export interface BudgetPieChartSliderRef {
  getCurrentValues: () => number[];
  saveCurrentValues: () => void;
}
