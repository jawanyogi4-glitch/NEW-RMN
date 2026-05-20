import { OffsiteTemplateChannelAdType } from 'types';
import type { OffsiteTemplateChannelAdTypes } from '../constants/template-form.constants';

export type PerChannelSelection = { placement: string; adType: string };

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

  for (const ch of channels) {
    const code = ch.code;
    const cfg = templateConfigByCode.get(code);
    if (!cfg) continue;

    const cur = next[code];
    const validPlacement = cfg.placements.some(p => p.value === cur?.placement);
    const validAd = cfg.adTypes.some(a => a.value === cur?.adType);

    if (!cur || !validPlacement || !validAd) {
      next[code] = {
        placement: cfg.placements[0]?.value ?? '',
        adType: cfg.adTypes[0]?.value ?? '',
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
