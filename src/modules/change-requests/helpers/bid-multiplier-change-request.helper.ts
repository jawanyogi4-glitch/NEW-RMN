import { ChangeRequest, Maybe, StatusType } from 'types';

export const BID_MULTIPLIER_CHANGE_INTENT = 'BID_MULTIPLIER';

export type BidMultiplierLeafMapping = {
  opId?: string;
  scope?: string;
  name?: string | null;
  id?: string | null;
  oldBidMultiplier?: number | null;
  newBidMultiplier?: number | null;
  approve?: boolean | null;
};

export type CreativeBidMultiplierMapping = {
  creativeId?: number | string;
  creativeName?: string;
  creativeStatus?: string;
  oldBidMultiplier?: number | null;
  newBidMultiplier?: number | null;
  targetingMultiplierMapping?: BidMultiplierLeafMapping[];
};

export type AdItemBidMultiplierMapping = {
  adItemId?: number | string;
  adItemName?: string;
  adItemStatus?: string;
  targetingMultiplierMapping?: BidMultiplierLeafMapping[];
  creativeTargetingMultiplierMapping?: CreativeBidMultiplierMapping[];
};

export type BidMultiplierApprovalRow = {
  rowKey: string;
  opId: string;
  name: string;
  source: 'KEYWORD' | 'CATEGORY';
  creativeId?: string;
  creativeName?: string;
  matchingType: 'AD_ITEM' | 'CREATIVE';
  oldBidMultiplier: number;
  newBidMultiplier: number;
};

export type CreativeLevelBidMultiplierChange = {
  creativeId: string;
  creativeName?: string;
  oldBidMultiplier: number;
  newBidMultiplier: number;
};

export type BidMultiplierApprovalCreativeItem = {
  id: number;
  name: string;
  status: StatusType;
};

export const buildBidMultiplierApprovalCreatives = (
  changes: CreativeLevelBidMultiplierChange[],
  creativeMapping: BidMultiplierApprovalCreativeItem[] = [],
): BidMultiplierApprovalCreativeItem[] => {
  const mappingById = new Map(creativeMapping.map(item => [item.id, item]));

  return changes.map(change => {
    const id = Number(change.creativeId);
    const existing = mappingById.get(id);

    if (existing) {
      return existing;
    }

    return {
      id,
      name: change.creativeName ?? `Creative ${change.creativeId}`,
      status: StatusType.Pending,
    };
  });
};

export const hasCreativeLevelBidMultiplierChange = (creative: CreativeBidMultiplierMapping) =>
  creative.oldBidMultiplier != null &&
  creative.newBidMultiplier != null &&
  creative.oldBidMultiplier !== creative.newBidMultiplier;

export const getCreativeLevelBidMultiplierChangesFromMapping = (
  mapping?: AdItemBidMultiplierMapping,
): CreativeLevelBidMultiplierChange[] =>
  (mapping?.creativeTargetingMultiplierMapping ?? []).filter(hasCreativeLevelBidMultiplierChange).map(creative => ({
    creativeId: String(creative.creativeId),
    creativeName: creative.creativeName,
    oldBidMultiplier: creative.oldBidMultiplier ?? 1,
    newBidMultiplier: creative.newBidMultiplier ?? 1,
  }));

export const getCreativeLevelBidMultiplierChanges = (
  changeRequest?: Maybe<ChangeRequest>,
  adItemId?: number,
): CreativeLevelBidMultiplierChange[] =>
  getCreativeLevelBidMultiplierChangesFromMapping(getBidMultiplierMappingForAdItem(changeRequest, adItemId));

export const getCreativeLevelBidMultiplierChange = (
  changeRequest?: Maybe<ChangeRequest>,
  adItemId?: number,
  creativeId?: number,
) =>
  getCreativeLevelBidMultiplierChanges(changeRequest, adItemId).find(
    change => Number(change.creativeId) === creativeId,
  );

export const getAllCreativeLevelBidMultiplierChanges = (changeRequest?: Maybe<ChangeRequest>) =>
  parseAdItemTargetingMultiplierMapping(changeRequest?.adItemTargetingMultiplierMapping).flatMap(mapping =>
    getCreativeLevelBidMultiplierChangesFromMapping(mapping),
  );

const normalizeLeafMappings = (raw: Record<string, unknown>): BidMultiplierLeafMapping[] =>
  (raw.targetingMultiplierMapping as BidMultiplierLeafMapping[] | undefined) ??
  (raw.targetingMultiplierInput as BidMultiplierLeafMapping[] | undefined) ??
  [];

const normalizeCreativeMapping = (raw: Record<string, unknown>): CreativeBidMultiplierMapping => ({
  creativeId: (raw.creativeId ?? raw.id) as number | string | undefined,
  creativeName: (raw.creativeName ?? raw.name) as string | undefined,
  creativeStatus: raw.creativeStatus as string | undefined,
  oldBidMultiplier: raw.oldBidMultiplier as number | null | undefined,
  newBidMultiplier: raw.newBidMultiplier as number | null | undefined,
  targetingMultiplierMapping: normalizeLeafMappings(raw),
});

const normalizeAdItemMapping = (raw: Record<string, unknown>): AdItemBidMultiplierMapping => {
  const creativeMappings =
    (raw.creativeTargetingMultiplierMapping as CreativeBidMultiplierMapping[] | undefined) ??
    (raw.creativeTargetingMapping as CreativeBidMultiplierMapping[] | undefined) ??
    (raw.creativeTargetBidMultMapping as CreativeBidMultiplierMapping[] | undefined) ??
    [];

  return {
    adItemId: raw.adItemId as number | string | undefined,
    adItemName: raw.adItemName as string | undefined,
    adItemStatus: raw.adItemStatus as string | undefined,
    targetingMultiplierMapping:
      normalizeLeafMappings(raw).length > 0
        ? normalizeLeafMappings(raw)
        : (raw.adItemTargetBidMultMapping as BidMultiplierLeafMapping[] | undefined) ?? [],
    creativeTargetingMultiplierMapping: creativeMappings.map(item =>
      normalizeCreativeMapping(item as Record<string, unknown>),
    ),
  };
};

export const isBidMultiplierChangeRequest = (changeRequest?: Maybe<ChangeRequest>) =>
  changeRequest?.changeIntent === BID_MULTIPLIER_CHANGE_INTENT;

export const parseAdItemTargetingMultiplierMapping = (
  mapping?: Maybe<ChangeRequest['adItemTargetingMultiplierMapping']>,
): AdItemBidMultiplierMapping[] => {
  if (!mapping) return [];
  const entries = Array.isArray(mapping) ? mapping : [mapping];
  return entries.map(entry => normalizeAdItemMapping(entry as Record<string, unknown>));
};

export const getBidMultiplierMappingForAdItem = (
  changeRequest?: Maybe<ChangeRequest>,
  adItemId?: number,
): AdItemBidMultiplierMapping | undefined => {
  if (!adItemId) return undefined;
  return parseAdItemTargetingMultiplierMapping(changeRequest?.adItemTargetingMultiplierMapping).find(
    entry => Number(entry.adItemId) === adItemId,
  );
};

export const getBidMultiplierChangeRequestAdItemId = (changeRequest?: Maybe<ChangeRequest>) => {
  const mapping = parseAdItemTargetingMultiplierMapping(changeRequest?.adItemTargetingMultiplierMapping)[0];
  if (mapping?.adItemId != null) return Number(mapping.adItemId);
  const metadata = changeRequest?.metadata as { adItemId?: number | string } | null | undefined;
  return metadata?.adItemId != null ? Number(metadata.adItemId) : undefined;
};

export const resolveLeafOpId = (
  leaf: BidMultiplierLeafMapping,
  context: {
    matchingType: 'AD_ITEM' | 'CREATIVE';
    creativeId?: string;
    adItemId?: number | string;
  },
): string | undefined => {
  if (leaf.opId) return leaf.opId;
  if (leaf.id != null && String(leaf.id).length > 0) return String(leaf.id);
  const namePart = leaf.name ?? '';
  if (!namePart) return undefined;
  const scope = (leaf.scope ?? 'KEYWORD').toUpperCase();
  return `${scope}|${namePart}|${context.matchingType}|${context.creativeId ?? ''}|${context.adItemId ?? ''}`;
};

const toApprovalRow = (
  leaf: BidMultiplierLeafMapping,
  options: {
    matchingType: 'AD_ITEM' | 'CREATIVE';
    creativeId?: string;
    creativeName?: string;
    adItemId?: number | string;
  },
): BidMultiplierApprovalRow | undefined => {
  const opId = resolveLeafOpId(leaf, options);
  if (!opId) return undefined;

  const scope = leaf.scope?.toUpperCase() === 'CATEGORY' ? 'CATEGORY' : 'KEYWORD';

  return {
    rowKey: opId,
    opId,
    name: leaf.name ?? leaf.id ?? '—',
    source: scope,
    creativeId: options.creativeId,
    creativeName: options.creativeName,
    matchingType: options.matchingType,
    oldBidMultiplier: leaf.oldBidMultiplier ?? 1,
    newBidMultiplier: leaf.newBidMultiplier ?? 1,
  };
};

export const flattenBidMultiplierApprovalRows = (mapping: AdItemBidMultiplierMapping): BidMultiplierApprovalRow[] => {
  const rows: BidMultiplierApprovalRow[] = [];

  mapping.targetingMultiplierMapping?.forEach(leaf => {
    const row = toApprovalRow(leaf, { matchingType: 'AD_ITEM', adItemId: mapping.adItemId });
    if (row) rows.push(row);
  });

  mapping.creativeTargetingMultiplierMapping?.forEach(creative => {
    const creativeId = creative.creativeId != null ? String(creative.creativeId) : undefined;
    const creativeName = creative.creativeName;

    creative.targetingMultiplierMapping?.forEach(leaf => {
      const row = toApprovalRow(leaf, {
        matchingType: 'CREATIVE',
        creativeId,
        creativeName,
        adItemId: mapping.adItemId,
      });
      if (row) rows.push(row);
    });
  });

  return rows;
};

export const getAllBidMultiplierApprovalRows = (changeRequest?: Maybe<ChangeRequest>) =>
  parseAdItemTargetingMultiplierMapping(changeRequest?.adItemTargetingMultiplierMapping).flatMap(entry =>
    flattenBidMultiplierApprovalRows(entry),
  );
