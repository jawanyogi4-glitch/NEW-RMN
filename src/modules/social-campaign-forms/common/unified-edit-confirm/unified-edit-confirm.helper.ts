import { StatusType, UnifiedAdItem, UnifiedAdItemBudgetDateUpdateInput } from 'types';
import type { BadgeStatus } from 'carter-dsl';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { DATE_FORMAT } from '@/common/constants';
import { MESSAGE as CAMPAIGN_DATE_MESSAGE } from '@/common/schemas/unified-campaign-schema.yup';
import { budgetDivideByHundred, budgetMultiplyByHundred } from '@/common/social.helper';
import type { UnifiedPlacementAssetFormRow } from '../../helpers/creative-form-type';
import type { UnifiedDisplayChannelGroup } from '../../creative/helpers/unified-display-ad.helper';
// eslint-disable-next-line max-len
import { isUnifiedPlacementRowChecked } from '../../creative/components/unified-creative-form/common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import {
  CampaignBudgetAdItemRow,
  CampaignDateAdItemRow,
  PlacementConfirmItem,
  UnifiedEditConfirmAdItem,
} from './unified-edit-confirm.types';

export type MediaPlanInclusionEntity = {
  status?: string | null;
  isAlreadyIncludedInMediaPlan?: boolean | null;
};

const MEDIA_PLAN_INCLUDED_STATUSES: ReadonlyArray<StatusType> = [
  StatusType.Active,
  StatusType.Pending,
  StatusType.Completed,
  StatusType.Paused,
];

const isIncludedByStatus = (status?: string | null): boolean =>
  MEDIA_PLAN_INCLUDED_STATUSES.includes((status ?? '').toUpperCase() as StatusType);

/**
 * Returns whether an ad item/creative is already part of a published media plan.
 * Accepts a status string (legacy call sites) or an entity with optional API flag.
 * When the API sends isAlreadyIncludedInMediaPlan=false but status is still
 * published (Active/Paused/etc.), status wins so legacy rows stay locked.
 */
export const isAlreadyInMediaPlan = (
  entityOrStatus?: string | null | MediaPlanInclusionEntity,
): boolean => {
  if (entityOrStatus == null) return false;

  if (typeof entityOrStatus === 'string') {
    return isIncludedByStatus(entityOrStatus);
  }

  const entity = entityOrStatus;
  if (entity.isAlreadyIncludedInMediaPlan === true) return true;

  return isIncludedByStatus(entity.status);
};

/** Media plan statuses where campaign-level post-publish confirm modals apply. */
export const MEDIA_PLAN_LIVE_STATUSES = [
  'PUBLISHED',
  'COMPLETED',
  'RETRY_PENDING',
  'PARTIAL',
] as const;

export const isMediaPlanLiveForEditConfirm = (status?: string | null): boolean =>
  MEDIA_PLAN_LIVE_STATUSES.includes(
    (status ?? '').toUpperCase() as (typeof MEDIA_PLAN_LIVE_STATUSES)[number],
  );

type CampaignEditConfirmGateInput = {
  internalMediaPlanId?: string | null;
  hasUnifiedChanges?: boolean;
  canCreateMediaPlan?: boolean | null;
};

export const isCampaignEditConfirmEnabled = (
  campaign?: CampaignEditConfirmGateInput | null,
  mediaPlanStatus?: string | null,
): boolean => {
  if (!campaign?.internalMediaPlanId) return false;

  // Already tied to a media plan (e.g. canCreateMediaPlan false) — no need to wait on status fetch.
  if (campaign.canCreateMediaPlan === false) return true;
  if (campaign.hasUnifiedChanges) return true;

  return isMediaPlanLiveForEditConfirm(mediaPlanStatus);
};

export type ConfirmDateValidationResult = {
  isValid: boolean;
  startDateError?: string;
  endDateError?: string;
};

const localizeDate = (value?: string | DateTimeType | null, timeZone?: string) => {
  if (!value) return null;
  const parsed = typeof value === 'string' ? DateTimeParser.utc(value) : value;
  if (!parsed?.isValid?.()) return null;
  return timeZone ? parsed.clone().tz(timeZone) : parsed;
};

export const formatConfirmDateTime = (value?: string | DateTimeType | null, timeZone?: string): string => {
  const localized = localizeDate(value, timeZone);
  if (!localized) return '—';
  return localized.format(DATE_FORMAT.MMM_DD_YYYY_HH_MM.replace(' | ', ' '));
};

/** Short label for table/subtitle: "Jul 5 → Aug 10" */
export const formatConfirmDateShort = (value?: string | DateTimeType | null, timeZone?: string): string => {
  const localized = localizeDate(value, timeZone);
  if (!localized) return '—';
  return localized.format(DATE_FORMAT.MMM_DD);
};

export const formatConfirmDateRange = (
  start?: string | DateTimeType | null,
  end?: string | DateTimeType | null,
  timeZone?: string,
  short = false,
): string => {
  if (short) {
    return `${formatConfirmDateShort(start, timeZone)} → ${formatConfirmDateShort(end, timeZone)}`;
  }
  return `${formatConfirmDateTime(start, timeZone)} → ${formatConfirmDateTime(end, timeZone)}`;
};

export const formatConfirmDateField = (value?: string | DateTimeType | null, timeZone?: string): string => {
  const localized = localizeDate(value, timeZone);
  if (!localized) return '—';
  return localized.format(DATE_FORMAT.MMM_DD_YYYY);
};

/** Chip label: "Sep 5, 2026" (no zero-padded day). */
export const formatConfirmDateChip = (value?: string | DateTimeType | null, timeZone?: string): string => {
  const localized = localizeDate(value, timeZone);
  if (!localized) return '—';
  return localized.format('MMM D, YYYY');
};

export const toComparableUtcIso = (value?: string | DateTimeType | null): string | null => {
  if (!value) return null;
  if (typeof value === 'string') {
    const parsed = DateTimeParser.utc(value);
    return parsed.isValid() ? parsed.toISOString() : null;
  }
  return value.isValid() ? value.clone().utc().toISOString() : null;
};

export const haveDatesChanged = (
  nextStart?: DateTimeType | string | null,
  nextEnd?: DateTimeType | string | null,
  prevStart?: string | null,
  prevEnd?: string | null,
): boolean => {
  const nextStartIso = toComparableUtcIso(nextStart);
  const nextEndIso = toComparableUtcIso(nextEnd);
  const prevStartIso = toComparableUtcIso(prevStart);
  const prevEndIso = toComparableUtcIso(prevEnd);
  return nextStartIso !== prevStartIso || nextEndIso !== prevEndIso;
};

/** Form budgets are display units; campaign.totalBudget from API is ×100. */
export const hasBudgetDecreased = (nextBudgetDisplay?: number | null, prevBudgetCents?: number | null): boolean => {
  const nextCents = budgetMultiplyByHundred(nextBudgetDisplay);
  const prevCents = Number(prevBudgetCents ?? 0);
  return nextCents < prevCents;
};

export const hasBudgetIncreased = (nextBudgetDisplay?: number | null, prevBudgetCents?: number | null): boolean => {
  const nextCents = budgetMultiplyByHundred(nextBudgetDisplay);
  const prevCents = Number(prevBudgetCents ?? 0);
  return nextCents > prevCents;
};

export const hasBudgetChanged = (nextBudgetDisplay?: number | null, prevBudgetCents?: number | null): boolean => {
  const nextCents = budgetMultiplyByHundred(nextBudgetDisplay);
  const prevCents = Number(prevBudgetCents ?? 0);
  return nextCents !== prevCents;
};

export const getBudgetDeltaDisplay = (nextBudgetDisplay?: number | null, prevBudgetCents?: number | null): number => {
  const previousDisplay = budgetDivideByHundred(Number(prevBudgetCents ?? 0));
  return Math.abs(Number(nextBudgetDisplay || 0) - previousDisplay);
};

export const isDateWithinRange = (
  date?: string | DateTimeType | null,
  rangeStart?: string | DateTimeType | null,
  rangeEnd?: string | DateTimeType | null,
): boolean => {
  if (!date || !rangeStart || !rangeEnd) return false;
  const d = typeof date === 'string' ? DateTimeParser.utc(date) : date.clone().utc();
  const start = typeof rangeStart === 'string' ? DateTimeParser.utc(rangeStart) : rangeStart.clone().utc();
  const end = typeof rangeEnd === 'string' ? DateTimeParser.utc(rangeEnd) : rangeEnd.clone().utc();
  if (!d.isValid() || !start.isValid() || !end.isValid()) return false;
  return (d.isSame(start) || d.isAfter(start)) && (d.isSame(end) || d.isBefore(end));
};

export const isAdItemWithinCampaignRange = (
  adItemStart?: string | null,
  adItemEnd?: string | null,
  campaignStart?: string | DateTimeType | null,
  campaignEnd?: string | DateTimeType | null,
): boolean => {
  return (
    isDateWithinRange(adItemStart, campaignStart, campaignEnd) &&
    isDateWithinRange(adItemEnd, campaignStart, campaignEnd)
  );
};

/** Mirrors unifiedCampaignEditSchema date rules used on Flight Dates & Budget. */
export const validateConfirmCampaignDates = (
  startDate?: DateTimeType | string | null,
  endDate?: DateTimeType | string | null,
): ConfirmDateValidationResult => {
  if (!startDate) {
    return { isValid: false, startDateError: CAMPAIGN_DATE_MESSAGE.START_DATE.REQUIRED };
  }
  if (!endDate) {
    return { isValid: false, endDateError: CAMPAIGN_DATE_MESSAGE.END_DATE.REQUIRED };
  }

  const start = DateTimeParser(startDate);
  const end = DateTimeParser(endDate);
  if (!start.isValid() || !end.isValid()) {
    return { isValid: false, endDateError: CAMPAIGN_DATE_MESSAGE.END_DATE.REQUIRED };
  }
  if (!start.isBefore(end)) {
    return { isValid: false, endDateError: CAMPAIGN_DATE_MESSAGE.END_DATE.START_DATE };
  }
  if (end.diff(start, 'hour') < 1) {
    return { isValid: false, endDateError: CAMPAIGN_DATE_MESSAGE.END_DATE.DURATION };
  }
  return { isValid: true };
};

/** Ad-item flight dates: campaign range + same start/end ordering rules. */
export const validateConfirmFlightDates = (
  startDate?: DateTimeType | string | null,
  endDate?: DateTimeType | string | null,
  campaignStartDate?: string | null,
  campaignEndDate?: string | null,
): ConfirmDateValidationResult => {
  const base = validateConfirmCampaignDates(startDate, endDate);
  if (!base.isValid) return base;

  const startIso = typeof startDate === 'string' ? startDate : startDate?.toISOString();
  const endIso = typeof endDate === 'string' ? endDate : endDate?.toISOString();
  if (!isAdItemWithinCampaignRange(startIso, endIso, campaignStartDate, campaignEndDate)) {
    return {
      isValid: false,
      endDateError: 'Flight dates must fall within the campaign date range',
    };
  }
  return { isValid: true };
};

export const getMinEndDateTime = (startDate?: DateTimeType | null, timeZone?: string): DateTimeType => {
  const now = timeZone ? DateTimeParser.tz(timeZone) : DateTimeParser();
  if (!startDate) return now.clone().add(1, 'hour');
  const parsedStart = DateTimeParser(startDate);
  return parsedStart.isBefore(now) ? now.clone().add(1, 'hour') : parsedStart.clone().add(1, 'hour');
};

export const isDateTimePassed = (value?: DateTimeType | string | null): boolean => {
  if (!value) return false;
  return DateTimeParser.utc(value).isBefore(DateTimeParser.utc());
};

/**
 * Mirrors unified-campaign-cap-form getDatePickerDisabledState for edit:
 * - Draft → fully editable
 * - Start + end both past → fully disabled
 * - Start past → start locked
 */
export const getConfirmDatePickerDisabledState = (
  startDate?: DateTimeType | string | null,
  endDate?: DateTimeType | string | null,
  status?: string | null,
): boolean | 'start' | 'end' => {
  if (status?.toUpperCase() === 'DRAFT') return false;
  const startPassed = isDateTimePassed(startDate);
  const endPassed = isDateTimePassed(endDate);
  if (startPassed && endPassed) return true;
  if (startPassed) return 'start';
  return false;
};

export const getMinStartDateTime = (timeZone?: string): DateTimeType => {
  const now = timeZone ? DateTimeParser.tz(timeZone) : DateTimeParser();
  return now.clone().add(1, 'hour');
};

export const mapUnifiedAdItemToConfirmItem = (item: UnifiedAdItem): UnifiedEditConfirmAdItem => ({
  id: String(item.id),
  name: item.name ?? 'Untitled Ad Item',
  status: item.status,
  effectiveStatus: item.effectiveStatus,
  startDate: item.startDate,
  endDate: item.endDate,
  lifetimeBudget: item.lifetimeBudget != null ? Number(item.lifetimeBudget) : null,
  spend: item.spend != null ? Number(item.spend) : item.totalSpend != null ? Number(item.totalSpend) : null,
});

export const buildDateModalRows = (
  adItems: UnifiedEditConfirmAdItem[],
  campaignStart: DateTimeType,
  campaignEnd: DateTimeType,
): CampaignDateAdItemRow[] => {
  return adItems.map(item => {
    const isOutOfRange = !isAdItemWithinCampaignRange(item.startDate, item.endDate, campaignStart, campaignEnd);
    return {
      ...item,
      selected: !isOutOfRange,
      isOutOfRange,
      customStartDate: null,
      customEndDate: null,
    };
  });
};

export const CAMPAIGN_DATE_OUT_OF_RANGE_MESSAGE =
  'Falls outside the new campaign range — inherit, or set custom dates within range';

export const hasValidCustomDatesInRange = (
  row: CampaignDateAdItemRow,
  campaignStart?: DateTimeType | null,
  campaignEnd?: DateTimeType | null,
): boolean => {
  if (!row.customStartDate || !row.customEndDate) return false;
  if (!validateConfirmCampaignDates(row.customStartDate, row.customEndDate).isValid) return false;
  if (!campaignStart || !campaignEnd) return true;
  return isAdItemWithinCampaignRange(
    row.customStartDate.toISOString(),
    row.customEndDate.toISOString(),
    campaignStart,
    campaignEnd,
  );
};

export const adItemNeedsDateSelection = (
  row: CampaignDateAdItemRow,
  campaignStart?: DateTimeType | null,
  campaignEnd?: DateTimeType | null,
): boolean => row.isOutOfRange && !hasValidCustomDatesInRange(row, campaignStart, campaignEnd);

export const buildBudgetModalRows = (adItems: UnifiedEditConfirmAdItem[]): CampaignBudgetAdItemRow[] => {
  return adItems.map(item => ({
    ...item,
    allocation: budgetDivideByHundred(Number(item.lifetimeBudget ?? 0)),
  }));
};

/** Increase flow: allocation inputs start at 0 (delta to distribute). */
export const buildBudgetIncreaseModalRows = (adItems: UnifiedEditConfirmAdItem[]): CampaignBudgetAdItemRow[] => {
  return adItems.map(item => ({
    ...item,
    allocation: 0,
  }));
};

export const getAdItemCurrentBudgetDisplay = (row: CampaignBudgetAdItemRow): number => {
  return budgetDivideByHundred(Number(row.lifetimeBudget ?? 0));
};

export const getAdItemStatusLabel = (status?: string | null, effectiveStatus?: string | null): string => {
  const value = (effectiveStatus || status || '').toUpperCase();
  if (value === 'ACTIVE' || value === 'LIVE' || value === 'PUBLISHED') return 'Live';
  if (value === 'DRAFT') return 'In Draft';
  if (value === 'PAUSED') return 'Paused';
  if (value === 'INACTIVE') return 'Inactive';
  if (value === 'COMPLETED') return 'Completed';
  if (!value) return '—';
  return value.charAt(0) + value.slice(1).toLowerCase();
};

export const getAdItemBadgeStatus = (status?: string | null, effectiveStatus?: string | null): BadgeStatus => {
  const value = (effectiveStatus || status || '').toUpperCase();
  if (value === 'ACTIVE' || value === 'LIVE' || value === 'PUBLISHED') return 'positive';
  if (value === 'DRAFT' || value === 'PAUSED') return 'notice';
  if (value === 'INACTIVE') return 'negative';
  if (value === 'COMPLETED') return 'neutral';
  return 'neutral';
};

export const areDateRowsReadyToConfirm = (
  rows: CampaignDateAdItemRow[],
  campaignStart?: DateTimeType | null,
  campaignEnd?: DateTimeType | null,
): boolean => {
  const selected = rows.filter(row => row.selected);
  if (selected.length === 0) return true;
  return selected.every(row => {
    if (!row.isOutOfRange) return true;
    return hasValidCustomDatesInRange(row, campaignStart, campaignEnd);
  });
};

export const buildDateBulkUpdatesWithTz = (
  rows: CampaignDateAdItemRow[],
  campaignStart: DateTimeType,
  campaignEnd: DateTimeType,
  timeZone: string,
): UnifiedAdItemBudgetDateUpdateInput[] => {
  return rows
    .filter(row => row.selected)
    .map(row => {
      const useCustom =
        row.customStartDate && row.customEndDate && hasValidCustomDatesInRange(row, campaignStart, campaignEnd);
      const start = useCustom ? row.customStartDate! : campaignStart;
      const end = useCustom ? row.customEndDate! : campaignEnd;
      return {
        id: row.id,
        startDate: DateUtils.getStartDateInUTC(start, timeZone) as string,
        endDate: DateUtils.getEndDateInUTC(end, timeZone) as string,
      };
    });
};

export const sumBudgetAllocations = (rows: CampaignBudgetAdItemRow[]): number => {
  return rows.reduce((sum, row) => sum + Number(row.allocation || 0), 0);
};

/** Absolute allocation on budget decrease: sum ≤ target, allocation ≥ spend per row. */
export const areBudgetDecreaseRowsValid = (rows: CampaignBudgetAdItemRow[], targetBudgetDisplay: number): boolean => {
  const total = Number(sumBudgetAllocations(rows).toFixed(2));
  const target = Number(Number(targetBudgetDisplay || 0).toFixed(2));
  if (total < 0 || total > target) return false;
  return rows.every(row => {
    const spendDisplay = budgetDivideByHundred(Number(row.spend ?? 0));
    return Number(row.allocation || 0) >= spendDisplay;
  });
};

export const isBudgetDecreaseFullyAllocated = (
  rows: CampaignBudgetAdItemRow[],
  targetBudgetDisplay: number,
): boolean => {
  const allocated = Number(sumBudgetAllocations(rows).toFixed(2));
  const target = Number(Number(targetBudgetDisplay || 0).toFixed(2));
  if (allocated !== target || target === 0) return false;
  return areBudgetDecreaseRowsValid(rows, targetBudgetDisplay);
};

/** Optional delta allocation on budget increase: sum ≤ increase, new budget ≥ spend per row. */
export const areBudgetIncreaseRowsValid = (rows: CampaignBudgetAdItemRow[], increaseDeltaDisplay: number): boolean => {
  const allocated = Number(sumBudgetAllocations(rows).toFixed(2));
  const delta = Number(Number(increaseDeltaDisplay || 0).toFixed(2));
  if (allocated < 0 || allocated > delta) return false;
  return rows.every(row => {
    const allocation = Number(row.allocation || 0);
    if (allocation <= 0) return true;
    const spendDisplay = budgetDivideByHundred(Number(row.spend ?? 0));
    const nextBudget = getAdItemCurrentBudgetDisplay(row) + allocation;
    return nextBudget >= spendDisplay;
  });
};

export const isBudgetIncreaseFullyAllocated = (
  rows: CampaignBudgetAdItemRow[],
  increaseDeltaDisplay: number,
): boolean => {
  const allocated = Number(sumBudgetAllocations(rows).toFixed(2));
  const delta = Number(Number(increaseDeltaDisplay || 0).toFixed(2));
  if (allocated !== delta || delta === 0) return false;
  return areBudgetIncreaseRowsValid(rows, increaseDeltaDisplay);
};

/** @deprecated Use areBudgetDecreaseRowsValid */
export const areBudgetRowsValid = areBudgetDecreaseRowsValid;

export const buildBudgetDecreaseBulkUpdates = (
  rows: CampaignBudgetAdItemRow[],
): UnifiedAdItemBudgetDateUpdateInput[] => {
  return rows.map(row => ({
    id: row.id,
    lifetimeBudget: budgetMultiplyByHundred(row.allocation),
  }));
};

export const buildBudgetIncreaseBulkUpdates = (
  rows: CampaignBudgetAdItemRow[],
): UnifiedAdItemBudgetDateUpdateInput[] => {
  return rows
    .filter(row => Number(row.allocation || 0) > 0)
    .map(row => ({
      id: row.id,
      lifetimeBudget: budgetMultiplyByHundred(getAdItemCurrentBudgetDisplay(row) + Number(row.allocation || 0)),
    }));
};

export const buildBudgetBulkUpdates = buildBudgetDecreaseBulkUpdates;

export const mergeAdItemUpdates = (
  ...lists: UnifiedAdItemBudgetDateUpdateInput[][]
): UnifiedAdItemBudgetDateUpdateInput[] => {
  const byId = new Map<string, UnifiedAdItemBudgetDateUpdateInput>();
  lists.flat().forEach(item => {
    const existing = byId.get(item.id) ?? { id: item.id };
    byId.set(item.id, {
      ...existing,
      ...item,
      id: item.id,
    });
  });
  return Array.from(byId.values());
};

export const formatCurrencyDisplay = (amountDisplay: number, currency = 'USD'): string => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amountDisplay || 0);
  } catch {
    return `$${Number(amountDisplay || 0).toLocaleString()}`;
  }
};

const getCheckedPlacementIds = (assets: UnifiedPlacementAssetFormRow[] | undefined): Set<string> => {
  const ids = new Set<string>();
  for (const row of assets ?? []) {
    if (!row?.placementId || !isUnifiedPlacementRowChecked(row)) continue;
    ids.add(String(row.placementId));
  }
  return ids;
};

const buildPlacementConfirmLookup = (
  channelGroups: UnifiedDisplayChannelGroup[],
): Map<string, PlacementConfirmItem> => {
  const lookup = new Map<string, PlacementConfirmItem>();
  for (const group of channelGroups) {
    for (const placement of group.placements) {
      const placementId = String(placement.placementId);
      lookup.set(placementId, {
        placementId,
        placementName: placement.placementName || placementId,
        channelCode: group.channelCode,
        channelName: group.channelName ?? group.channelCode,
        logoUrl: group.channelLogo ?? undefined,
      });
    }
  }
  return lookup;
};

const toPlacementConfirmItem = (
  placementId: string,
  lookup: Map<string, PlacementConfirmItem>,
  assets: UnifiedPlacementAssetFormRow[] | undefined,
): PlacementConfirmItem => {
  const fromLookup = lookup.get(placementId);
  if (fromLookup) return fromLookup;

  const row = (assets ?? []).find(item => String(item.placementId) === placementId);
  return {
    placementId,
    placementName: row?.placementName?.trim() || placementId,
  };
};

export const diffCreativePlacementChanges = (
  initialAssets: UnifiedPlacementAssetFormRow[] | undefined,
  currentAssets: UnifiedPlacementAssetFormRow[] | undefined,
  channelGroups: UnifiedDisplayChannelGroup[],
): { added: PlacementConfirmItem[]; removed: PlacementConfirmItem[] } => {
  const lookup = buildPlacementConfirmLookup(channelGroups);
  const initialChecked = getCheckedPlacementIds(initialAssets);
  const currentChecked = getCheckedPlacementIds(currentAssets);

  const added = Array.from(currentChecked)
    .filter(id => !initialChecked.has(id))
    .map(id => toPlacementConfirmItem(id, lookup, currentAssets));

  const removed = Array.from(initialChecked)
    .filter(id => !currentChecked.has(id))
    .map(id => toPlacementConfirmItem(id, lookup, initialAssets));

  return { added, removed };
};
