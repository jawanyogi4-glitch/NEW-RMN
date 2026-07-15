import type { UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import type { UnifiedDisplayChannelGroup } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';
import { parseOffsiteTemplateChannelConfiguration } from './native-cards-template.util';

export function getLockedPlacementIdsFromTemplate(
  selectedTemplate: { channelConfiguration?: unknown } | null | undefined,
): ReadonlySet<string> | undefined {
  const config = parseOffsiteTemplateChannelConfiguration(
    (selectedTemplate as { channelConfiguration?: unknown } | null | undefined)?.channelConfiguration,
  );
  const ids = config
    .map(c => String(c.placementId).trim())
    .filter((id, index, arr) => Boolean(id) && arr.indexOf(id) === index);
  return ids.length > 0 ? new Set(ids) : undefined;
}

function buildPlacementMetaById(
  channelGroups: UnifiedDisplayChannelGroup[],
): Map<string, { aspectRatio?: string; placementName?: string }> {
  const placementMetaById = new Map<string, { aspectRatio?: string; placementName?: string }>();
  for (const group of channelGroups) {
    for (const p of group?.placements ?? []) {
      const pid = String(p?.placementId ?? '').trim();
      if (!pid) continue;
      const placementName = p.placementName?.trim() || undefined;
      placementMetaById.set(pid, {
        aspectRatio: p.aspectRatios?.[0] ?? p.aspectRatio,
        placementName,
      });
    }
  }
  return placementMetaById;
}

/**
 * Ensures only template-linked placements stay checked; all other rows are unchecked.
 * Returns a new array when mutated, or null when `current` already matches.
 */
export function syncLockedTemplatePlacementRows(
  current: UnifiedPlacementAssetFormRow[],
  lockedPlacementIds: ReadonlySet<string>,
  channelGroups: UnifiedDisplayChannelGroup[],
): UnifiedPlacementAssetFormRow[] | null {
  const placementMetaById = buildPlacementMetaById(channelGroups);
  const next = [...current];
  let mutated = false;

  for (let i = 0; i < next.length; i++) {
    const pid = String(next[i].placementId ?? '').trim();
    if (!pid) continue;
    const shouldCheck = lockedPlacementIds.has(pid);
    if (next[i].isPlacementChecked !== shouldCheck) {
      next[i] = { ...next[i], placementId: pid, isPlacementChecked: shouldCheck };
      mutated = true;
    }
  }

  lockedPlacementIds.forEach(pid => {
    if (next.some(row => String(row.placementId) === pid)) return;
    const meta = placementMetaById.get(pid);
    if (!meta) return;
    next.push({
      placementId: pid,
      isPlacementChecked: true,
      ...placementNameFieldsForApi({ placementName: meta.placementName }),
      ...(meta.aspectRatio ? { aspectRatio: meta.aspectRatio } : {}),
    });
    mutated = true;
  });

  return mutated ? next : null;
}
