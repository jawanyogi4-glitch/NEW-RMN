import type { ChipIntent } from 'carter-dsl';
import { StatusType } from 'types';

/**
 * Maps status values to carter-dsl Chip intents.
 * Pass `isLive` for Active entities that should show as live/online.
 * Booleans map to Active/Inactive (e.g. ad-slot status flags).
 */
export const getStatusChipIntent = (
  status?: StatusType | string | boolean | null,
  isLive?: boolean,
): ChipIntent => {
  if (isLive) return 'positive';

  if (typeof status === 'boolean') {
    return status ? 'positive' : 'inactive';
  }

  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    case StatusType.Completed:
      return 'neutral';
    case StatusType.Paused:
    case StatusType.Draft:
    case StatusType.Pending:
      return 'warning';
    case StatusType.Denied:
      return 'negative';
    default:
      return 'neutral';
  }
};
