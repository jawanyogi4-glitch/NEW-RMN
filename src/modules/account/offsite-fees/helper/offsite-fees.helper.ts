import {
  EnumOffsiteInvoiceTerm,
  EnumOffsitePaymentTerm,
  GetOffsiteFeesQuery,
  OffsiteFeesInput,
  OffsitePlatformFeeTierInput,
  OffsiteSeatTierSummaryDto,
  SeatResponse,
} from 'types';
import { DSP_CHANNELS } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';

export enum OffsiteSeatType {
  BYOS = 'BYOS',
  CarterSeat = 'Carter Seat',
}

type OffsiteFeesQueryData = NonNullable<GetOffsiteFeesQuery['getOffsiteFees']>;

export const getOffsiteFeeChannelName = (channelCode: string, seats?: Array<SeatResponse | null> | null): string => {
  const seatName = seats?.find(seat => seat?.channelCode === channelCode)?.channelName;
  if (seatName) return seatName;

  return DSP_CHANNELS[channelCode] ?? channelCode;
};

const getConfiguredSeats = (seats: Array<SeatResponse | null> | null | undefined) =>
  (seats ?? []).filter(seat => Boolean(seat?.channelCode));

export const hasConfiguredSeats = (seats: Array<SeatResponse | null> | null | undefined) =>
  getConfiguredSeats(seats).length > 0;

const toFormDecimal = (value: string | number | null | undefined, fallback = '0'): string => {
  if (value == null || value === '') return fallback;
  return String(value);
};

export const toPlatformFeeTierIndex = (index: number): string => `T${index + 1}`;

export const formatPlatformFeeTierIndex = (tierIndex: string | number | null | undefined): string => {
  const value = String(tierIndex ?? '').trim();
  if (!value) return '';
  return value.startsWith('T') ? value : `T${value}`;
};

export const formatPlatformFeeTierLabel = (tierIndex: string | number | null | undefined): string => {
  const formatted = formatPlatformFeeTierIndex(tierIndex);
  if (!formatted) return '';
  return `Tier ${formatted.replace(/^T/i, '')}`;
};

/** Badge copy for PageHeader: e.g. "Jun 2026 · Tier 3 locked" */
export const getCurrentLockedTierBadgeLabel = (
  currentTier?: OffsiteSeatTierSummaryDto | null,
): string | undefined => {
  const tierIndex = currentTier?.ownSeat?.tierIndex ?? currentTier?.carterSeat?.tierIndex;
  if (tierIndex == null || String(tierIndex).trim() === '') return undefined;

  const tierLabel = formatPlatformFeeTierLabel(tierIndex);
  if (!tierLabel) return undefined;

  return `${DateTimeParser().format('MMM YYYY')} · ${tierLabel} locked`;
};

const buildPlatformFeeTiers = (
  tiers?: OffsiteFeesQueryData['platformFeeTiers'],
): Array<OffsitePlatformFeeTierInput> => {
  const mapped = (tiers ?? []).map((tier, index) => ({
    tierIndex: formatPlatformFeeTierIndex(tier?.tierIndex) || toPlatformFeeTierIndex(index),
    minMonthSpendDollar: toFormDecimal(tier?.minMonthSpendDollar),
    maxMonthSpendDollar:
      tier?.maxMonthSpendDollar == null || tier?.maxMonthSpendDollar === ''
        ? null
        : toFormDecimal(tier?.maxMonthSpendDollar),
    ownFeePct: toFormDecimal(tier?.ownFeePct),
    carterFeePct: toFormDecimal(tier?.carterFeePct),
  }));

  // Always show at least one editable tier row — empty table is poor UX (DSP-2845).
  return mapped.length > 0 ? normalizePlatformFeeTiers(mapped) : [createEmptyPlatformFeeTier()];
};

export const buildOffsiteFeesFormValues = (data?: OffsiteFeesQueryData | null): OffsiteFeesInput => {
  const mediaHostingFee = data?.mediaHostingFee;

  return {
    mediaHostingFee: {
      audioCpmFeeDollar: toFormDecimal(mediaHostingFee?.audioCpmFeeDollar),
      ctvCpmFeeDollar: toFormDecimal(mediaHostingFee?.ctvCpmFeeDollar),
      displayCpmFeeDollar: toFormDecimal(mediaHostingFee?.displayCpmFeeDollar),
      invoiceTerm: mediaHostingFee?.invoiceTerm ?? EnumOffsiteInvoiceTerm.Monthly,
      mediaFeePct: toFormDecimal(mediaHostingFee?.mediaFeePct),
      nativeCpmFeeDollar: toFormDecimal(mediaHostingFee?.nativeCpmFeeDollar),
      paymentTerm: mediaHostingFee?.paymentTerm ?? EnumOffsitePaymentTerm.Net30,
      videoCpmFeeDollar: toFormDecimal(mediaHostingFee?.videoCpmFeeDollar),
    },
    platformFeeTiers: buildPlatformFeeTiers(data?.platformFeeTiers),
  };
};

export const createEmptyPlatformFeeTier = (
  overrides?: Partial<OffsitePlatformFeeTierInput>,
): OffsitePlatformFeeTierInput => ({
  tierIndex: toPlatformFeeTierIndex(0),
  minMonthSpendDollar: '0',
  maxMonthSpendDollar: null,
  ownFeePct: '0',
  carterFeePct: '0',
  ...overrides,
});

/** Last tier is open-ended (∞) when max is null. */
export const isLastTierMaxOpen = (tiers: OffsitePlatformFeeTierInput[]): boolean => {
  const lastTier = tiers.at(-1);
  return lastTier?.maxMonthSpendDollar == null;
};

export const normalizePlatformFeeTiers = (
  tiers: OffsitePlatformFeeTierInput[],
): OffsitePlatformFeeTierInput[] => {
  if (!tiers.length) {
    return [createEmptyPlatformFeeTier()];
  }

  const withIndexes = tiers.map((tier, index, arr) => {
    const isLast = index === arr.length - 1;
    return {
      ...tier,
      tierIndex: toPlatformFeeTierIndex(index),
      // Preserve null (= ∞) on last tier; do not force non-last nulls.
      maxMonthSpendDollar: isLast
        ? tier.maxMonthSpendDollar ?? null
        : tier.maxMonthSpendDollar == null
          ? ''
          : tier.maxMonthSpendDollar,
    };
  });

  return withIndexes.map((tier, index) => {
    if (index === 0) {
      return { ...tier, minMonthSpendDollar: '0' };
    }

    const previousMax = withIndexes[index - 1]?.maxMonthSpendDollar;
    return {
      ...tier,
      minMonthSpendDollar:
        previousMax != null && previousMax !== '' ? String(previousMax) : tier.minMonthSpendDollar,
    };
  });
};

export const addPlatformFeeTier = (tiers: OffsitePlatformFeeTierInput[]): OffsitePlatformFeeTierInput[] => {
  // If current last tier is open-ended, close it so user can set a finite max before the new last stays ∞.
  const prepared = tiers.map((tier, index) => {
    if (index !== tiers.length - 1) return tier;
    if (tier.maxMonthSpendDollar == null) {
      return { ...tier, maxMonthSpendDollar: '' };
    }
    return tier;
  });

  const lastTier = prepared.at(-1);
  const nextMin =
    lastTier?.maxMonthSpendDollar != null && lastTier.maxMonthSpendDollar !== ''
      ? String(lastTier.maxMonthSpendDollar)
      : (lastTier?.minMonthSpendDollar ?? '0');

  return normalizePlatformFeeTiers([
    ...prepared,
    createEmptyPlatformFeeTier({
      minMonthSpendDollar: nextMin,
      maxMonthSpendDollar: null,
      ownFeePct: lastTier?.ownFeePct ?? '0',
      carterFeePct: lastTier?.carterFeePct ?? '0',
    }),
  ]);
};

export const removePlatformFeeTier = (
  tiers: OffsitePlatformFeeTierInput[],
  index: number,
): OffsitePlatformFeeTierInput[] => {
  if (tiers.length <= 1) return tiers;
  return normalizePlatformFeeTiers(tiers.filter((_, tierIndex) => tierIndex !== index));
};

export const setLastTierMaxOpen = (
  tiers: OffsitePlatformFeeTierInput[],
  keepOpen: boolean,
): OffsitePlatformFeeTierInput[] => {
  if (!tiers.length) return [createEmptyPlatformFeeTier()];

  return normalizePlatformFeeTiers(
    tiers.map((tier, index) => {
      if (index !== tiers.length - 1) return tier;
      return {
        ...tier,
        maxMonthSpendDollar: keepOpen ? null : tier.maxMonthSpendDollar ?? '',
      };
    }),
  );
};

export const OFFSITE_FEES_HELPER_CONTENT = [
  {
    title: 'Last month sets your tier -',
    description: `Prior-month spend resolves this month's platform-fee %, locked for the month.`,
  },
  {
    title: 'Spend more, pay less -',
    description: `Higher tiers carry a lower fee % - keep spending to drop into the next band.`,
  },
  {
    title: 'Tiers are per account -',
    description: `Ranges and fees are editable for this account.`,
  },
  {
    title: 'Hosting never changes with tier -',
    description: `Flat per ad type - Display, Video, Native, CTV, Audio.`,
  },
];
