import { parseDimensions } from '@/modules/social-campaign-forms/helpers/unified-placement-form-v2.helper';
import MediaService from '@/services/media/media.service';
import { UnifiedDisplayChannelGroup, UnifiedDisplayPlacementEntry } from '../helpers/unified-display-ad.helper';

export function placementAspectToNumber(aspectRatio?: string | null): number | null {
  if (!aspectRatio?.trim()) return null;
  const m = aspectRatio.replace(/\s/g, '').match(/^([\d.]+)[:xX/]([\d.]+)$/);
  if (!m) return null;
  const w = parseFloat(m[1]);
  const h = parseFloat(m[2]);
  if (!w || !h) return null;
  return w / h;
}

export function ratiosMatch(a: number, b: number, relTol = 0.01): boolean {
  const base = Math.max(a, b);
  return base > 0 && Math.abs(a - b) / base <= relTol;
}

export type PlacementAspectMatch = {
  placement: UnifiedDisplayPlacementEntry;
  matchedAspectLabel: string;
};

/** Aspect targets from placement labels and from `dimensions` strings (aligned with video placement sync). */
function placementImageRatioCandidates(p: UnifiedDisplayPlacementEntry): Array<{ ratio: number; label: string }> {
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

/**
 * Returns placements whose declared aspect ratio(s) or listed pixel sizes match the image's width/height ratio.
 */
export function findPlacementsMatchingImageRatio(
  channelGroups: UnifiedDisplayChannelGroup[],
  imageWidth: number,
  imageHeight: number,
): PlacementAspectMatch[] {
  if (!imageWidth || !imageHeight) return [];
  const imageRatio = imageWidth / imageHeight;
  const placements = channelGroups.flatMap(g => g.placements);
  const out: PlacementAspectMatch[] = [];

  for (const p of placements) {
    const candidates = placementImageRatioCandidates(p);
    let matchedLabel: string | undefined;
    for (const { ratio: target, label } of candidates) {
      if (ratiosMatch(imageRatio, target)) {
        matchedLabel = label;
        break;
      }
    }
    if (matchedLabel != null) {
      out.push({ placement: p, matchedAspectLabel: matchedLabel });
    }
  }

  return out;
}
