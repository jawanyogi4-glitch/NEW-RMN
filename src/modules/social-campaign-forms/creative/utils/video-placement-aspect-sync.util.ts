import { parseDimensions } from '@/modules/social-campaign-forms/helpers/unified-placement-form-v2.helper';
import MediaService from '@/services/media/media.service';
import type { UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';
import type { UnifiedDisplayChannelGroup, UnifiedDisplayPlacementEntry } from '../helpers/unified-display-ad.helper';

export function placementAspectToNumber(aspectRatio?: string | null): number | null {
  if (!aspectRatio?.trim()) return null;
  const m = aspectRatio.replace(/\s/g, '').match(/^([\d.]+)[:xX/]([\d.]+)$/);
  if (!m) return null;
  const w = parseFloat(m[1]);
  const h = parseFloat(m[2]);
  if (!w || !h) return null;
  return w / h;
}

/** Width:height targets from placement labels and from `dimensions` strings (e.g. 1080x1920). */
function placementVideoRatioCandidates(p: UnifiedDisplayPlacementEntry): Array<{ ratio: number; label: string }> {
  const out: Array<{ ratio: number; label: string }> = [];

  let labels: string[] = [];
  if (Array.isArray(p.aspectRatios) && p.aspectRatios.length > 0) {
    labels = p.aspectRatios;
  } else if (p.aspectRatio) {
    labels = [p.aspectRatio];
  }

  for (const label of labels) {
    const ratio = placementAspectToNumber(label);
    if (ratio != null) out.push({ ratio, label });
  }

  const dimStr = typeof p.dimensions === 'string' ? p.dimensions : '';
  for (const { width: dw, height: dh } of parseDimensions(dimStr)) {
    if (!dw || !dh) continue;
    const ratio = dw / dh;
    const label = new MediaService().aspectRatioLabelFromDimensions(dw, dh) ?? `${dw}:${dh}`;
    out.push({ ratio, label });
  }

  return out;
}

export function ratiosMatch(a: number, b: number, relTol = 0.1): boolean {
  const base = Math.max(a, b);
  return base > 0 && Math.abs(a - b) / base <= relTol;
}

export type PlacementAspectSyncResult = {
  placementAssets: UnifiedPlacementAssetFormRow[];
  touchedPlacementIds: string[];
};

/**
 * For a video's pixel dimensions, match placements by aspect labels (`9:16`, `9/16`, `9x16`, …)
 * or by listed `dimensions` sizes (e.g. 1080x1920). Assigns `assetUrl`, checks the row, and sets
 * `aspectRatio` to the matched label.
 */
export function mergePlacementAssetsForVideoDimensions(
  placementAssets: UnifiedPlacementAssetFormRow[],
  channelGroups: UnifiedDisplayChannelGroup[],
  assetUrl: string,
  width: number,
  height: number,
): PlacementAspectSyncResult {
  const url = typeof assetUrl === 'string' ? assetUrl.trim() : '';
  if (!url || !width || !height) {
    return { placementAssets: [...placementAssets], touchedPlacementIds: [] };
  }

  let next = [...placementAssets];
  const touchedPlacementIds: string[] = [];
  const videoRatio = width / height;
  const placements = channelGroups.flatMap(g => g.placements);

  for (const p of placements) {
    const placementId = String(p.placementId);
    const candidates = placementVideoRatioCandidates(p);
    let matchedLabel: string | undefined;
    for (const { ratio: target, label } of candidates) {
      if (ratiosMatch(videoRatio, target)) {
        matchedLabel = label;
        break;
      }
    }
    if (matchedLabel == null) continue;

    const idx = next.findIndex(a => String(a.placementId) === placementId);
    if (idx >= 0 && next[idx].isPlacementChecked === false) continue;
    if (idx >= 0 && next[idx].assetUrl?.trim()) continue;

    const row: UnifiedPlacementAssetFormRow = {
      ...(idx >= 0 ? next[idx] : {}),
      placementId,
      ...placementNameFieldsForApi(p),
      assetUrl: url,
      aspectRatio: matchedLabel,
      isPlacementChecked: true,
      mainImageWidth: width,
      mainImageHeight: height,
      creativeSize: `${Math.round(width)}x${Math.round(height)}`,
    };

    if (idx >= 0) next[idx] = row;
    else next.push(row);
    touchedPlacementIds.push(placementId);
  }

  return { placementAssets: next, touchedPlacementIds };
}
