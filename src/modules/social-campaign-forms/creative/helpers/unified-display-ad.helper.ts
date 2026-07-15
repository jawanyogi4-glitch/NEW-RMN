import { useMemo } from 'react';
import { AdSlotChannelData, ChannelCode, Maybe, UnifiedAdItem, UnifiedPlacement } from 'types';
import {
  AdTypeData,
  AdTypeTreeNode,
  CampaignObjectiveData,
  ChannelData,
  ChannelWithPlacementTree,
  DeviceTypeTreeNode,
  LegacyPlacementRow,
  PlacementWithSelected,
  TreePlacementRow,
} from '../../ad-item/helper/placement.types';

export type UnifiedDisplayPlacementEntry = Omit<PlacementWithSelected, 'channelName' | 'isSelected'> & {
  aspectRatios: string[];
};

export type UnifiedPlacementWithChannelGroup = {
  channelGroup: UnifiedDisplayChannelGroup | null;
  placement: UnifiedDisplayPlacementEntry | null;
  linkedAssetUrl?: string;
} | null;

/** All parseable WxH sizes for a placement (covers multi-size `dimensions` strings). */
export function resolvePlacementAdSizes(placement: UnifiedDisplayPlacementEntry): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (s: string) => { if (!seen.has(s)) { seen.add(s); out.push(s); } };

  const { width, height } = placement.metadata ?? {};
  if (width && height) add(`${width}x${height}`);

  if (placement.dimensions) {
    const re = /(\d+)\s*[xX×]\s*(\d+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(placement.dimensions)) !== null) add(`${m[1]}x${m[2]}`);
  }

  if (placement.aspectRatio) {
    const m = placement.aspectRatio.match(/^(\d+)[xX×](\d+)$/);
    if (m) add(`${m[1]}x${m[2]}`);
  }

  return out;
}

/** First parseable WxH size — kept for callers that need a single value. */
export function resolvePlacementAdSize(placement: UnifiedDisplayPlacementEntry): string | null {
  return resolvePlacementAdSizes(placement)[0] ?? null;
}

/** Returns the first size from `selectedSizes` that this placement supports, or null if none match. */
export function matchPlacementAdSize(
  placement: UnifiedDisplayPlacementEntry,
  selectedSizes: string[],
): string | null {
  const placementSizes = resolvePlacementAdSizes(placement);
  return selectedSizes.find(s => placementSizes.indexOf(s) !== -1) ?? null;
}

export function resolveUnifiedDisplayAspectRatios(placement: Record<string, unknown> | null | undefined): string[] {
  if (!placement) return [];
  const raw: string[] = [];
  const add = (v: unknown) => {
    if (v == null) return;
    if (typeof v === 'string') {
      const s = v.trim();
      if (s) raw.push(s);
      return;
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      raw.push(String(v));
    }
  };
  add(placement.aspectRatio);
  const meta = placement.metadata as { aspect_ratio?: string } | undefined;
  add(meta?.aspect_ratio);
  const arr = placement.aspectRatios;
  if (Array.isArray(arr)) {
    arr.forEach((r: unknown) => add(r));
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of raw) {
    const key = r.replaceAll(/\s/g, '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

export function flattenUnifiedDisplayPlacementData(channels: ChannelData[]): UnifiedDisplayPlacementEntry[] {
  const flattened: UnifiedDisplayPlacementEntry[] = [];

  channels?.forEach(channel => {
    const treeChannel = channel as ChannelWithPlacementTree;
    const nodes = treeChannel.nodes;
    if (nodes && Array.isArray(nodes)) {
      nodes.forEach((adTypeNode: AdTypeTreeNode) => {
        adTypeNode.nodes?.forEach((deviceTypeNode: DeviceTypeTreeNode) => {
          deviceTypeNode.nodes?.forEach((placement: TreePlacementRow) => {
            const aspectRatios = resolveUnifiedDisplayAspectRatios(placement as unknown as Record<string, unknown>);
            const dimensions =
              placement?.dimensions ??
              (Array.isArray(placement.sizes) ? placement.sizes?.filter(Boolean).join(', ') : undefined);

            flattened.push({
              placementId: placement.placementId,
              placementName: placement.placementName,
              adSlotId: placement.adSlotId,
              dimensions,
              aspectRatio: aspectRatios[0],
              aspectRatios,
              metadata: placement.metadata,
              adTypeName: adTypeNode.adTypeName || undefined,
            });
          });
        });
      });
      return;
    }

    channel.data?.forEach((campaignObjective: CampaignObjectiveData) => {
      campaignObjective.data?.forEach((adType: AdTypeData) => {
        adType.data?.forEach((placement: LegacyPlacementRow) => {
          const aspectRatios = resolveUnifiedDisplayAspectRatios(placement as unknown as Record<string, unknown>);
          flattened.push({
            ...placement,
            campaignObjectiveName: campaignObjective.campaignObjectiveName || undefined,
            adTypeName: adType.adTypeName || undefined,
            aspectRatio:
              aspectRatios[0] ??
              (placement?.aspectRatio || placement?.metadata?.aspect_ratio
                ? String(placement?.aspectRatio || placement?.metadata?.aspect_ratio)
                : undefined),
            aspectRatios,
          });
        });
      });
    });
  });

  return flattened;
}

export type UnifiedDisplayChannelGroup = {
  channelCode: string;
  channelName?: string | null;
  channelLogo?: string | null;
  placements: UnifiedDisplayPlacementEntry[];
};

type SlotChannel = AdSlotChannelData & { dspCode?: string | null; channelCode?: string | null };

const WALMART_OFFSITE = 'WALMART_OFFSITE' as const;

const PLACEMENT_ID_PREFIX_TO_CHANNEL_CODE: ReadonlyArray<{
  prefix: string;
  channelCode: ChannelCode | typeof WALMART_OFFSITE;
}> = [
  { prefix: 'walmartoffsite_', channelCode: WALMART_OFFSITE },
  { prefix: 'snapchat_', channelCode: ChannelCode.Snapchat },
  { prefix: 'tiktok_', channelCode: ChannelCode.Tiktok },
  { prefix: 'ttd_', channelCode: ChannelCode.TradeDesk },
  { prefix: 'dv360_', channelCode: ChannelCode.Dv360 },
  { prefix: 'yahoo_', channelCode: ChannelCode.YahooDsp },
  { prefix: 'ig_', channelCode: ChannelCode.MetaInstagram },
  { prefix: 'fb_', channelCode: ChannelCode.MetaFacebook },
];

function resolveDspCodeFromPayload(ch: Maybe<SlotChannel>): string | undefined {
  const fromPayload = ch?.dspCode ?? ch?.channelCode;
  if (typeof fromPayload === 'string' && fromPayload.trim()) return fromPayload.trim();
  return undefined;
}

function inferChannelCodeFromPlacements(placements: UnifiedDisplayPlacementEntry[]): string | undefined {
  for (const p of placements) {
    const id = String(p.placementId ?? '').toLowerCase();
    if (!id) continue;
    for (const { prefix, channelCode } of PLACEMENT_ID_PREFIX_TO_CHANNEL_CODE) {
      if (id.startsWith(prefix)) return channelCode;
    }
  }
  return undefined;
}

/** Only trust prefix inference when it matches a DSP on this ad item (avoids stray guesses). */
function inferChannelCodeFromPlacementsMatchingAdAccounts(
  placements: UnifiedDisplayPlacementEntry[],
  dspCodes: string[],
): string | undefined {
  const guessed = inferChannelCodeFromPlacements(placements);
  if (!guessed) return undefined;
  if (dspCodes.length === 0) return guessed;
  const upper = guessed.toUpperCase();
  const hit = dspCodes.find(d => d.trim().toUpperCase() === upper);
  return hit?.trim();
}

function resolveDspCodeByAdAccountIndex(index: number, dspCodes: string[]): string {
  if (dspCodes.length === 1) return dspCodes[0];
  return dspCodes[index] ?? dspCodes[0] ?? '';
}

function buildChannelGroups(
  channels: Maybe<Array<Maybe<AdSlotChannelData>>> | undefined,
  adItem: UnifiedAdItem | undefined,
): UnifiedDisplayChannelGroup[] {
  const dspCodes =
    (adItem?.adAccounts ?? [])
      .map(a => a?.dspCode)
      .filter((c): c is string => typeof c === 'string' && c.trim().length > 0) ?? [];

  const accounts = (adItem?.adAccounts ?? []).filter(Boolean);
  const list = channels ?? [];

  return list.map((ch, i) => {
    const placements = flattenUnifiedDisplayPlacementData([ch as unknown as ChannelData]).map(p => {
      const {
        channelName: _c,
        isSelected: _s,
        ...row
      } = p as UnifiedDisplayPlacementEntry & {
        channelName?: string | null;
        isSelected?: boolean;
      };
      return row;
    });

    const channelCode =
      resolveDspCodeFromPayload(ch) ??
      inferChannelCodeFromPlacementsMatchingAdAccounts(placements, dspCodes) ??
      resolveDspCodeByAdAccountIndex(i, dspCodes);

    const codeKey = channelCode.trim().toUpperCase();
    const fromSlot = ch?.dspLogoUrl;
    const fromAccount = accounts.find(a => a?.dspCode === codeKey)?.logoUrl;

    return {
      channelCode,
      channelName: ch?.channelName ?? undefined,
      channelLogo: fromSlot?.trim() || fromAccount?.trim() || null,
      placements,
    };
  });
}

function filterByInventory(
  groups: UnifiedDisplayChannelGroup[],
  inventoryPlacements: UnifiedPlacement[],
): UnifiedDisplayChannelGroup[] {
  const allowed = new Set<string | number>();
  inventoryPlacements.forEach(p => {
    if (p.groupId != null) allowed.add(p.groupId);
  });
  return groups
    .map(g => ({
      ...g,
      placements: g.placements.filter(p => allowed.has(p.placementId)),
    }))
    .filter(g => g.placements.length > 0);
}

export const useUnifiedDisplayPlacements = (options: {
  channels?: Maybe<Array<Maybe<AdSlotChannelData>>>;
  adItem?: UnifiedAdItem;
  isEditMode?: boolean;
}) => {
  const { channels = [], adItem, isEditMode } = options;

  const channelGroups = useMemo(() => {
    const groups = buildChannelGroups(channels, adItem);
    const inv = adItem?.inventory?.placements;
    if (isEditMode && inv && inv.length > 0) {
      return filterByInventory(groups, inv);
    }
    return groups;
  }, [channels, adItem, isEditMode]);

  return { channelGroups };
};
