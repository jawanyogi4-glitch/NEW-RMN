import { UnifiedAdItemBudgetDateUpdateInput } from 'types';
import { DateTimeType } from '@/lib/date-time-parser';

export type UnifiedEditConfirmAdItem = {
  id: string;
  name: string;
  status?: string | null;
  effectiveStatus?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  lifetimeBudget?: number | null;
  spend?: number | null;
};

export type CampaignDateAdItemRow = UnifiedEditConfirmAdItem & {
  selected: boolean;
  isOutOfRange: boolean;
  /** Set when user picks dates within the new campaign range for an out-of-range row. */
  customStartDate?: DateTimeType | null;
  customEndDate?: DateTimeType | null;
};

export type CampaignBudgetAdItemRow = UnifiedEditConfirmAdItem & {
  allocation: number;
};

export type PlacementConfirmItem = {
  placementId: string;
  placementName: string;
  channelName?: string;
  channelCode?: string;
  logoUrl?: string;
};

export type CampaignEditConfirmResult = {
  adItemUpdates: UnifiedAdItemBudgetDateUpdateInput[];
};

export type CampaignDateModalConfirmPayload = {
  startDate: DateTimeType;
  endDate: DateTimeType;
  adItemUpdates: UnifiedAdItemBudgetDateUpdateInput[];
};

export type CampaignBudgetModalConfirmPayload = {
  adItemUpdates: UnifiedAdItemBudgetDateUpdateInput[];
};
