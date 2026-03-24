import { AD_PRIORITY } from '@/common/picker-options';

export const getAdItemPriority = (priority?: number) =>
  priority ? `${priority ?? 0}. ${AD_PRIORITY[Number(priority ?? 1) - 1]}` : undefined;
