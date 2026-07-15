import { DialogProps } from '@mui/material';
import { AdItemTargetingPerformance, BidMultiplierScope, Creative } from 'types';

export type BidMultiplierTargetingEntry = {
  row: AdItemTargetingPerformance;
  scope: BidMultiplierScope;
};

export type BidMultiplierDialogProps = {
  onClose: () => void;
  selectedRows?: AdItemTargetingPerformance[];
  targetingEntries?: BidMultiplierTargetingEntry[];
  selectedCreatives?: Creative[];
  goalBid?: number;
  adItemId: string;
  scope?: BidMultiplierScope;
  onSuccess?: () => void;
} & DialogProps;

export const DEFAULT_BID_MULTIPLIER = 1;
