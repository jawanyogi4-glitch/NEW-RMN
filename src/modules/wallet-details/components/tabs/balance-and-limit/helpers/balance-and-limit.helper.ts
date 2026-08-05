import { WalletBalanceSummary } from 'types';
import { numericHelper } from '@/common/helpers';

export type BalanceRowVariant = 'total' | 'fee' | 'available' | 'plain' | 'default';

export type BalanceRow = {
  label: string;
  value: string;
  variant?: BalanceRowVariant;
};

export const formatMoney = (amount?: number | null, { signed = false }: { signed?: boolean } = {}) => {
  const value = Math.abs(amount ?? 0);
  const formatted = numericHelper(value, {
    append: '$',
    includeZero: true,
    defaultValue: '$0',
  });
  return signed ? `−${formatted}` : formatted;
};

export const getSpendPercentage = (spent: number, limit: number) => {
  if (!limit) return 0;
  return Math.min((spent / limit) * 100, 100);
};

export const getBalanceRows = (summary: WalletBalanceSummary): BalanceRow[] => [
  {
    label: 'Total wallet balance',
    value: formatMoney(summary.totalWalletBalance),
    variant: 'total',
  },
  {
    label: '− Consumed Amount (Running + Fees)',
    value: formatMoney(summary.consumedAmount),
  },
  {
    label: '− Total Unused Amount',
    value: formatMoney(summary.totalUnusedAmount),
  },
  {
    label: '− Available for Campaigns',
    value: formatMoney(summary.availableForCampaigns),
  },
  {
    label: '− Locked Campaigns (Draft + Active)',
    value: formatMoney(summary.lockedInCampaigns, { signed: true }),
    variant: 'plain',
  },
  {
    label: `− Fee reserve · ${summary.feeReserveDescription}`,
    value: formatMoney(summary.feeReserve, { signed: true }),
    variant: 'fee',
  },
  {
    label: '= Available balance',
    value: formatMoney(summary.availableBalance),
    variant: 'available',
  },
];
