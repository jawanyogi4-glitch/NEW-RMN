import { MediaPlanFieldChange, UnifiedPendingChange, UnifiedPendingChangeEntityType } from 'types';
import type { PlacementConfirmItem } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.types';
import { formatConfirmDateRange } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';
import { budgetDivideByHundred } from '@/common/social.helper';

/** Client-side semantic categories for pending changes (API may omit changeKind). */
export enum UnifiedPendingChangeKind {
  AdType = 'AD_TYPE',
  Age = 'AGE',
  Asset = 'ASSET',
  Audience = 'AUDIENCE',
  AudioCard = 'AUDIO_CARD',
  AutoOptimizeCohort = 'AUTO_OPTIMIZE_COHORT',
  BackgroundColor = 'BACKGROUND_COLOR',
  BidStrategyGoal = 'BID_STRATEGY_GOAL',
  BidStrategyGoalValue = 'BID_STRATEGY_GOAL_VALUE',
  BudgetDecrease = 'BUDGET_DECREASE',
  BudgetIncrease = 'BUDGET_INCREASE',
  CallToAction = 'CALL_TO_ACTION',
  CarouselCards = 'CAROUSEL_CARDS',
  ClickUrl = 'CLICK_URL',
  Cohort = 'COHORT',
  Date = 'DATE',
  Description = 'DESCRIPTION',
  DestinationUrl = 'DESTINATION_URL',
  Device = 'DEVICE',
  FrequencyCap = 'FREQUENCY_CAP',
  FrequencyCapDuration = 'FREQUENCY_CAP_DURATION',
  Gender = 'GENDER',
  Geo = 'GEO',
  GoalBid = 'GOAL_BID',
  Headline = 'HEADLINE',
  ImpressionTracking = 'IMPRESSION_TRACKING',
  Keywords = 'KEYWORDS',
  MaxBid = 'MAX_BID',
  Name = 'NAME',
  NativeCard = 'NATIVE_CARD',
  OperatingSystem = 'OPERATING_SYSTEM',
  Placement = 'PLACEMENT',
  PlacementAssets = 'PLACEMENT_ASSETS',
  Platform = 'PLATFORM',
  ProductCard = 'PRODUCT_CARD',
  SupportingAsset = 'SUPPORTING_ASSET',
  Targeting = 'TARGETING',
  TrackingUrl = 'TRACKING_URL',
  VideoCard = 'VIDEO_CARD',
}

export const CHANGE_KIND_LABELS: Partial<Record<UnifiedPendingChangeKind, string>> = {
  [UnifiedPendingChangeKind.Date]: 'Campaign Dates',
  [UnifiedPendingChangeKind.BudgetIncrease]: 'Budget Increase',
  [UnifiedPendingChangeKind.BudgetDecrease]: 'Budget Decrease',
  [UnifiedPendingChangeKind.Placement]: 'Placement Added',
  [UnifiedPendingChangeKind.Name]: 'Name Change',
  [UnifiedPendingChangeKind.BidStrategyGoal]: 'Bid Strategy',
  [UnifiedPendingChangeKind.Audience]: 'Audiences',
  [UnifiedPendingChangeKind.Targeting]: 'Targeting',
};

export const getChangeKindLabel = (changeKind: UnifiedPendingChangeKind): string =>
  CHANGE_KIND_LABELS[changeKind] ??
  changeKind
    .split('_')
    .map((word: string) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');

export type RepublishEntitySelection = {
  campaignId: string;
  adItemIds: string[];
  creativeIds: string[];
};

export const inferChangeKind = (change: UnifiedPendingChange): UnifiedPendingChangeKind => {
  const fieldKey = change.fieldKey?.toLowerCase() ?? '';
  if (fieldKey.includes('date') || fieldKey === 'startdate' || fieldKey === 'enddate') {
    return UnifiedPendingChangeKind.Date;
  }
  if (fieldKey.includes('placement')) {
    return UnifiedPendingChangeKind.Placement;
  }
  if (fieldKey.includes('budget')) {
    const oldNum = Number(change.oldValue);
    const newNum = Number(change.newValue);
    if (!Number.isNaN(oldNum) && !Number.isNaN(newNum) && newNum < oldNum) {
      return UnifiedPendingChangeKind.BudgetDecrease;
    }
    return UnifiedPendingChangeKind.BudgetIncrease;
  }
  if (fieldKey === 'name') {
    return UnifiedPendingChangeKind.Name;
  }
  if (fieldKey.includes('bid')) {
    return UnifiedPendingChangeKind.BidStrategyGoal;
  }
  if (fieldKey.includes('audience')) {
    return UnifiedPendingChangeKind.Audience;
  }
  return UnifiedPendingChangeKind.Name;
};

const normalizeEntityId = (id: string | number | null | undefined): string => (id == null ? '' : String(id));

export const filterPendingChangesForSelection = (
  changes: UnifiedPendingChange[],
  selection: RepublishEntitySelection,
): UnifiedPendingChange[] => {
  const campaignId = normalizeEntityId(selection.campaignId);
  const adItemIds = new Set(selection.adItemIds.map(normalizeEntityId));
  const creativeIds = new Set(selection.creativeIds.map(normalizeEntityId));

  return changes.filter(change => {
    const entityId = normalizeEntityId(change.entityId);
    if (change.entityType === UnifiedPendingChangeEntityType.Campaign) {
      return entityId === campaignId;
    }
    if (change.entityType === UnifiedPendingChangeEntityType.AdItem) {
      return adItemIds.has(entityId);
    }
    if (change.entityType === UnifiedPendingChangeEntityType.Creative) {
      return creativeIds.has(entityId);
    }
    return false;
  });
};

export type PendingChangeGroup = {
  changeKind: UnifiedPendingChangeKind;
  label: string;
  changes: UnifiedPendingChange[];
};

export const groupPendingChangesByKind = (changes: UnifiedPendingChange[]): PendingChangeGroup[] => {
  const map = new Map<UnifiedPendingChangeKind, UnifiedPendingChange[]>();
  changes.forEach(change => {
    const kind = inferChangeKind(change);
    const existing = map.get(kind) ?? [];
    existing.push(change);
    map.set(kind, existing);
  });
  return Array.from(map.entries()).map(([changeKind, groupChanges]) => ({
    changeKind,
    label: getChangeKindLabel(changeKind),
    changes: groupChanges,
  }));
};

export const findFieldChange = (
  versionFieldChanges: MediaPlanFieldChange[] | null | undefined,
  fieldKey: string,
  dspFieldKey?: string | null,
): MediaPlanFieldChange | undefined =>
  versionFieldChanges?.find(change => {
    if (change.field !== fieldKey) return false;
    if (dspFieldKey && change.dspFieldKey) {
      return change.dspFieldKey === dspFieldKey;
    }
    return true;
  });

export type PendingDateFieldChange = {
  changeId: string;
  oldValue?: string | null;
  newValue?: string | null;
};

export type PendingDateAdItemRow = {
  entityId: string;
  entityName: string;
  changeIds: string[];
  startChange?: PendingDateFieldChange;
  endChange?: PendingDateFieldChange;
};

export type PendingDateChangesView = {
  campaignStart?: PendingDateFieldChange;
  campaignEnd?: PendingDateFieldChange;
  adItems: PendingDateAdItemRow[];
};

const isStartDateField = (fieldKey: string): boolean => fieldKey.toLowerCase().includes('start');
const isEndDateField = (fieldKey: string): boolean => fieldKey.toLowerCase().includes('end');

const toPendingDateFieldChange = (change: UnifiedPendingChange): PendingDateFieldChange => ({
  changeId: change.id,
  oldValue: typeof change.oldValue === 'string' ? change.oldValue : null,
  newValue: typeof change.newValue === 'string' ? change.newValue : null,
});

export const buildPendingDateChangesView = (changes: UnifiedPendingChange[]): PendingDateChangesView => {
  const campaignChanges = changes.filter(change => change.entityType === UnifiedPendingChangeEntityType.Campaign);
  const adItemChanges = changes.filter(change => change.entityType === UnifiedPendingChangeEntityType.AdItem);

  const campaignStartChange = campaignChanges.find(change => isStartDateField(change.fieldKey));
  const campaignEndChange = campaignChanges.find(change => isEndDateField(change.fieldKey));

  const adItemMap = new Map<string, PendingDateAdItemRow>();
  adItemChanges.forEach(change => {
    const entityId = normalizeEntityId(change.entityId);
    const existing = adItemMap.get(entityId) ?? {
      entityId,
      entityName: change.entityName ?? entityId,
      changeIds: [],
    };

    const fieldChange = toPendingDateFieldChange(change);
    if (isStartDateField(change.fieldKey)) {
      existing.startChange = fieldChange;
    }
    if (isEndDateField(change.fieldKey)) {
      existing.endChange = fieldChange;
    }
    existing.changeIds.push(change.id);
    adItemMap.set(entityId, existing);
  });

  return {
    campaignStart: campaignStartChange ? toPendingDateFieldChange(campaignStartChange) : undefined,
    campaignEnd: campaignEndChange ? toPendingDateFieldChange(campaignEndChange) : undefined,
    adItems: Array.from(adItemMap.values()),
  };
};

export const getPendingAdItemDateDisplay = (
  row: PendingDateAdItemRow,
  timeZone?: string,
): string => {
  const newStart = row.startChange?.newValue;
  const newEnd = row.endChange?.newValue;

  if (newStart && newEnd) {
    return formatConfirmDateRange(newStart, newEnd, timeZone, true);
  }
  if (newEnd) {
    return formatConfirmDateRange(row.endChange?.oldValue, newEnd, timeZone, true);
  }
  if (newStart) {
    return formatConfirmDateRange(row.startChange?.oldValue, newStart, timeZone, true);
  }
  return '—';
};

const isBudgetField = (fieldKey: string): boolean => fieldKey.toLowerCase().includes('budget');

const toBudgetCents = (value: unknown): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

export type PendingBudgetAdItemRow = {
  entityId: string;
  entityName: string;
  changeId: string;
  oldValueCents: number;
  newValueCents: number;
};

export type PendingBudgetChangesView = {
  adItems: PendingBudgetAdItemRow[];
  previousDisplay: number;
  nextBudgetDisplay: number;
  budgetDelta: number;
};

export const buildPendingBudgetChangesView = (changes: UnifiedPendingChange[]): PendingBudgetChangesView => {
  const campaignChange = changes.find(
    change =>
      change.entityType === UnifiedPendingChangeEntityType.Campaign && isBudgetField(change.fieldKey ?? ''),
  );
  const adItemChanges = changes.filter(
    change => change.entityType === UnifiedPendingChangeEntityType.AdItem && isBudgetField(change.fieldKey ?? ''),
  );

  const adItems: PendingBudgetAdItemRow[] = adItemChanges.map(change => ({
    entityId: normalizeEntityId(change.entityId),
    entityName: change.entityName ?? String(change.entityId),
    changeId: change.id,
    oldValueCents: toBudgetCents(change.oldValue),
    newValueCents: toBudgetCents(change.newValue),
  }));

  let previousCents: number;
  let nextCents: number;

  if (campaignChange) {
    previousCents = toBudgetCents(campaignChange.oldValue);
    nextCents = toBudgetCents(campaignChange.newValue);
  } else {
    previousCents = adItems.reduce((sum, row) => sum + row.oldValueCents, 0);
    nextCents = adItems.reduce((sum, row) => sum + row.newValueCents, 0);
  }

  const previousDisplay = budgetDivideByHundred(previousCents);
  const nextBudgetDisplay = budgetDivideByHundred(nextCents);
  const budgetDelta = Math.abs(nextBudgetDisplay - previousDisplay);

  return {
    adItems,
    previousDisplay,
    nextBudgetDisplay,
    budgetDelta,
  };
};

export const formatPendingChangeValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(item => formatPendingChangeValue(item)).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

type RawPlacementValue = {
  placementId?: string;
  placement_id?: string;
  placementName?: string;
  placement_name?: string;
  name?: string;
  channelCode?: string;
  channelName?: string;
  dspCode?: string;
  logoUrl?: string;
};

const normalizePlacementPayload = (value: unknown): unknown => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
    try {
      return JSON.parse(trimmed);
    } catch {
      return value;
    }
  }
  return value;
};

const toPlacementConfirmItem = (raw: unknown, fallbackDspCode?: string): PlacementConfirmItem | null => {
  if (!raw || typeof raw !== 'object') return null;

  const placement = raw as RawPlacementValue;
  const placementId = placement.placementId ?? placement.placement_id;
  if (!placementId) return null;

  const placementName =
    placement.placementName?.trim() ||
    placement.placement_name?.trim() ||
    placement.name?.trim() ||
    String(placementId);

  const channelCode = placement.channelCode ?? placement.dspCode ?? fallbackDspCode;

  return {
    placementId: String(placementId),
    placementName,
    channelCode,
    channelName: placement.channelName,
    logoUrl: placement.logoUrl,
  };
};

const dedupePlacementsById = (placements: PlacementConfirmItem[]): PlacementConfirmItem[] => {
  const seen = new Set<string>();
  return placements.filter(placement => {
    if (seen.has(placement.placementId)) return false;
    seen.add(placement.placementId);
    return true;
  });
};

const parsePlacementList = (value: unknown, fallbackDspCode?: string): PlacementConfirmItem[] => {
  const normalized = normalizePlacementPayload(value);
  if (!normalized) return [];

  if (Array.isArray(normalized)) {
    return dedupePlacementsById(
      normalized
        .map(item => toPlacementConfirmItem(item, fallbackDspCode))
        .filter((item): item is PlacementConfirmItem => item !== null),
    );
  }

  const single = toPlacementConfirmItem(normalized, fallbackDspCode);
  return single ? [single] : [];
};

export type PlacementChangeDiff = {
  added: PlacementConfirmItem[];
  removed: PlacementConfirmItem[];
};

export const diffPlacementsFromChange = (
  change: UnifiedPendingChange,
  fallbackDspCode?: string,
): PlacementChangeDiff => {
  const dspCode = change.dspFieldKeys?.[0]?.dspCode ?? fallbackDspCode;
  const newPlacements = parsePlacementList(change.newValue, dspCode);
  const oldPlacements = parsePlacementList(change.oldValue, dspCode);

  const oldIds = new Set(oldPlacements.map(placement => placement.placementId));
  const newIds = new Set(newPlacements.map(placement => placement.placementId));

  return {
    added: newPlacements.filter(placement => !oldIds.has(placement.placementId)),
    removed: oldPlacements.filter(placement => !newIds.has(placement.placementId)),
  };
};

export const extractAddedPlacementsFromChange = (
  change: UnifiedPendingChange,
  fallbackDspCode?: string,
): PlacementConfirmItem[] => diffPlacementsFromChange(change, fallbackDspCode).added;

export const extractRemovedPlacementsFromChange = (
  change: UnifiedPendingChange,
  fallbackDspCode?: string,
): PlacementConfirmItem[] => diffPlacementsFromChange(change, fallbackDspCode).removed;

export const getPlacementGroupLabel = (
  changes: UnifiedPendingChange[],
  fallbackDspCode?: string,
): string => {
  let hasAdded = false;
  let hasRemoved = false;

  changes.forEach(change => {
    const { added, removed } = diffPlacementsFromChange(change, fallbackDspCode);
    if (added.length) hasAdded = true;
    if (removed.length) hasRemoved = true;
  });

  if (hasAdded && hasRemoved) return 'Placement Changes';
  if (hasRemoved) return 'Placement Removed';
  return 'Placement Added';
};

export const enrichPlacementRowsWithChannelLogos = (
  placements: PlacementConfirmItem[],
  channelLogoByCode: Record<string, string | undefined>,
): PlacementConfirmItem[] =>
  placements.map(placement => ({
    ...placement,
    logoUrl: placement.logoUrl ?? (placement.channelCode ? channelLogoByCode[placement.channelCode] : undefined),
  }));
