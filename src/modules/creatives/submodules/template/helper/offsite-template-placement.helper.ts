import { OffsiteTemplateChannelAdType } from 'types';
import type { OffsiteTemplateChannelAdTypes } from '../constants/template-form.constants';

export type PerChannelSelection = { placement: string; adType: string };

export type TemplateAdMediaKind = 'display' | 'video';

const DISPLAY_AD_TYPES = new Set<string>([
  OffsiteTemplateChannelAdType.Display,
  OffsiteTemplateChannelAdType.NativeDisplay,
]);

const VIDEO_AD_TYPES = new Set<string>([
  OffsiteTemplateChannelAdType.Video,
  OffsiteTemplateChannelAdType.NativeVideo,
]);

export function getAdTypeMediaKind(adType: string): TemplateAdMediaKind | null {
  const normalized = String(adType ?? '').trim();
  if (!normalized) return null;
  if (DISPLAY_AD_TYPES.has(normalized)) return 'display';
  if (VIDEO_AD_TYPES.has(normalized)) return 'video';
  return null;
}

export function findChannelAdTypeForMediaKind(
  cfg: OffsiteTemplateChannelAdTypes,
  kind: TemplateAdMediaKind,
): string | null {
  const allowed = kind === 'display' ? DISPLAY_AD_TYPES : VIDEO_AD_TYPES;
  const match = cfg.adTypes.find(a => allowed.has(a.value));
  return match?.value ?? null;
}

/**
 * Resolves the template-wide media family from current channel selections.
 * Returns null when channels disagree or no ad type is set.
 */
export function resolveTemplateAdMediaKind(
  placementAdByChannel: Record<string, PerChannelSelection>,
): TemplateAdMediaKind | null {
  let resolved: TemplateAdMediaKind | null = null;
  for (const sel of Object.values(placementAdByChannel)) {
    const kind = getAdTypeMediaKind(sel.adType);
    if (!kind) continue;
    if (resolved == null) {
      resolved = kind;
      continue;
    }
    if (resolved !== kind) return null;
  }
  return resolved;
}

/**
 * Sets every selected channel to the channel-specific ad type for the given media family,
 * preserving each channel's placement when still valid.
 */
export function syncPlacementAdByChannelToMediaKind(
  placementAdByChannel: Record<string, PerChannelSelection>,
  channels: ReadonlyArray<{ code: string }>,
  templateConfigByCode: Map<string, OffsiteTemplateChannelAdTypes>,
  kind: TemplateAdMediaKind,
): Record<string, PerChannelSelection> {
  const next: Record<string, PerChannelSelection> = { ...placementAdByChannel };

  for (const ch of channels) {
    const cfg = templateConfigByCode.get(ch.code);
    if (!cfg) continue;

    const adType = findChannelAdTypeForMediaKind(cfg, kind);
    if (!adType) continue;

    const cur = next[ch.code];
    const validPlacement = cfg.placements.some(p => p.value === cur?.placement);
    next[ch.code] = {
      placement: validPlacement ? cur!.placement : cfg.placements[0]?.value ?? '',
      adType,
    };
  }

  return next;
}

const AD_TYPE_LABELS: Record<OffsiteTemplateChannelAdType, string> = {
  [OffsiteTemplateChannelAdType.Display]: 'Display',
  [OffsiteTemplateChannelAdType.NativeDisplay]: 'Native Display',
  [OffsiteTemplateChannelAdType.NativeVideo]: 'Native Video',
  [OffsiteTemplateChannelAdType.Video]: 'Video',
};

function adTypeLabel(value: OffsiteTemplateChannelAdType): string {
  return AD_TYPE_LABELS[value] ?? value;
}

export function buildOffsiteTemplateConfigByChannel(
  rows: Array<{
    channelCode: string;
    nativeAdTypes: Array<OffsiteTemplateChannelAdType>;
    placements: Array<{ placementId: string; placementName: string }>;
  }> | null | undefined,
): Map<string, OffsiteTemplateChannelAdTypes> {
  const map = new Map<string, OffsiteTemplateChannelAdTypes>();
  for (const row of rows ?? []) {
    map.set(row.channelCode, {
      placements: row.placements.map(p => ({
        label: p.placementName,
        value: p.placementId,
      })),
      adTypes: row.nativeAdTypes.map(at => ({
        label: adTypeLabel(at),
        value: at,
      })),
    });
  }
  return map;
}

/**
 * Ensures every selected channel has a valid placement/adType pair from the template config catalog.
 * Used on load so edit-mode dirty detection matches what the Channels & Placements UI displays.
 */
export function normalizePlacementAdByChannel(
  placementAdByChannel: Record<string, PerChannelSelection>,
  channels: ReadonlyArray<{ code: string }>,
  templateConfigByCode: Map<string, OffsiteTemplateChannelAdTypes>,
): Record<string, PerChannelSelection> {
  const next = { ...placementAdByChannel };
  let changed = false;

  const existingKind = resolveTemplateAdMediaKind(placementAdByChannel);

  for (const ch of channels) {
    const code = ch.code;
    const cfg = templateConfigByCode.get(code);
    if (!cfg) continue;

    const cur = next[code];
    const validPlacement = cfg.placements.some(p => p.value === cur?.placement);
    const validAd = cfg.adTypes.some(a => a.value === cur?.adType);

    if (!cur || !validPlacement || !validAd) {
      const inheritedAdType =
        existingKind != null
          ? findChannelAdTypeForMediaKind(cfg, existingKind)
          : null;
      next[code] = {
        placement: cfg.placements[0]?.value ?? '',
        adType: inheritedAdType ?? cfg.adTypes[0]?.value ?? '',
      };
      changed = true;
    }
  }

  for (const key of Object.keys(next)) {
    if (!channels.some(c => c.code === key)) {
      delete next[key];
      changed = true;
    }
  }

  return changed ? next : placementAdByChannel;
}
