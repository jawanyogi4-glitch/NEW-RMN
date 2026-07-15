import {
  AdItemTargetingPerformance,
  BidMultiplierScope,
  BidMultipliersInput,
  Creative,
  CreativeTargetingMultiplierInput,
  PerformanceMatchingType,
  TargetingMultiplierInput,
} from 'types';
import { DEFAULT_BID_MULTIPLIER } from '../../types/bid-multiplier.types';
import { getKeywordNameForBidMultiplierApi, getTargetingRowKey } from './bid-multiplier-row.helper';

export type BidMultiplierTableRow = {
  rowKey: string;
  entryType: 'targeting' | 'creative';
  scope?: BidMultiplierScope;
  sourceRow?: AdItemTargetingPerformance;
  sourceCreative?: Creative;
  name: string;
  type: 'Ad item' | 'Creative';
  goalBid: number;
  bidMultiplier: number;
  oldBidMultiplier: number;
  updatedBid: number;
  percentageChange: number;
  inputValue?: string;
};

export const toBidMultiplierTableRows = (
  selectedRows: AdItemTargetingPerformance[] = [],
  scope: BidMultiplierScope,
  fallbackGoalBid?: number,
): BidMultiplierTableRow[] =>
  selectedRows.map(row => {
    const oldBidMultiplier = row.bidMultiplier ?? DEFAULT_BID_MULTIPLIER;
    const parsedFallbackGoalBid = Number(fallbackGoalBid);
    const goalBid =
      Number.isFinite(parsedFallbackGoalBid) && parsedFallbackGoalBid > 0 ? parsedFallbackGoalBid : Number(row.avgBid ?? 0);
    const updatedBid = Number.parseFloat((goalBid * oldBidMultiplier).toFixed(2));
    const percentageChange =
      goalBid > 0 ? Number.parseFloat((((updatedBid - goalBid) / goalBid) * 100).toFixed(2)) : 0;

    return {
      rowKey: getTargetingRowKey(row, scope),
      entryType: 'targeting',
      scope,
      sourceRow: row,
      name:
        scope === BidMultiplierScope.Category
          ? (row.name ?? []).join(' > ') || 'Unknown'
          : getKeywordNameForBidMultiplierApi(row.name) || 'Unknown',
      type: row.matchingType === PerformanceMatchingType.AdItem ? 'Ad item' : 'Creative',
      goalBid,
      bidMultiplier: oldBidMultiplier,
      oldBidMultiplier,
      updatedBid,
      percentageChange,
      inputValue: String(oldBidMultiplier),
    };
  });

export const toCreativeBidMultiplierTableRows = (creatives: Creative[] = [], goalBid: number): BidMultiplierTableRow[] =>
  creatives.map(creative => {
    const oldBidMultiplier = creative.bidMultiplier ?? DEFAULT_BID_MULTIPLIER;
    const updatedBid = Number.parseFloat((goalBid * oldBidMultiplier).toFixed(2));
    const percentageChange =
      goalBid > 0 ? Number.parseFloat((((updatedBid - goalBid) / goalBid) * 100).toFixed(2)) : 0;

    return {
      rowKey: String(creative.id),
      entryType: 'creative',
      sourceCreative: creative,
      name: creative.name ?? 'Unknown',
      type: 'Creative',
      goalBid,
      bidMultiplier: oldBidMultiplier,
      oldBidMultiplier,
      updatedBid,
      percentageChange,
      inputValue: String(oldBidMultiplier),
    };
  });

const toTargetingMultiplierInput = (
  row: BidMultiplierTableRow,
  scope: BidMultiplierScope,
  newBidMultiplier: number,
): TargetingMultiplierInput => ({
  scope,
  ...(scope === BidMultiplierScope.Keyword
    ? { name: getKeywordNameForBidMultiplierApi(row.sourceRow?.name) || row.name }
    : { id: row.sourceRow?.categoryId ?? row.name }),
  oldBidMultiplier: row.oldBidMultiplier,
  newBidMultiplier,
});

export const buildBidMultipliersInput = (
  adItemId: string,
  rows: BidMultiplierTableRow[],
): BidMultipliersInput | undefined => {
  const changedRows = rows.filter(row => row.bidMultiplier !== row.oldBidMultiplier);
  if (!changedRows.length) return undefined;

  const adItemTargetBidMultInput: TargetingMultiplierInput[] = [];
  const creativeMap = new Map<string, CreativeTargetingMultiplierInput>();

  changedRows.forEach(row => {
    if (row.entryType === 'creative' && row.sourceCreative?.id) {
      creativeMap.set(String(row.sourceCreative.id), {
        creativeId: String(row.sourceCreative.id),
        oldBidMultiplier: row.oldBidMultiplier,
        newBidMultiplier: row.bidMultiplier,
      });
      return;
    }

    if (!row.scope || !row.sourceRow) return;

    const multiplierInput = toTargetingMultiplierInput(row, row.scope, row.bidMultiplier);

    if (row.sourceRow.matchingType === PerformanceMatchingType.AdItem) {
      adItemTargetBidMultInput.push(multiplierInput);
      return;
    }

    const creativeId = row.sourceRow.creativeIds?.[0];
    if (!creativeId) return;

    const existing = creativeMap.get(creativeId) ?? {
      creativeId,
      targetingMultiplierInput: [],
    };
    existing.targetingMultiplierInput = [...(existing.targetingMultiplierInput ?? []), multiplierInput];
    creativeMap.set(creativeId, existing);
  });

  return {
    adItemId,
    ...(adItemTargetBidMultInput.length ? { adItemTargetBidMultInput } : {}),
    ...(creativeMap.size
      ? { creativeTargetBidMultInput: Array.from(creativeMap.values()) }
      : {}),
  };
};
