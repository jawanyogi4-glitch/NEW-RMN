import type { UnifiedPlacementAssetFormRow } from '../../helpers/creative-form-type';
import type { UnifiedDisplayChannelGroup } from '../helpers/unified-display-ad.helper';
import { findPlacementsMatchingImageRatio } from './placement-aspect-match.util';

export function mergeTemplateVariablesIntoNativePlacementRows(
  rows: UnifiedPlacementAssetFormRow[],
  templateId: string,
  templateVariables: Record<string, unknown>,
): UnifiedPlacementAssetFormRow[] {
  return rows.map(row => {
    if (String(row.templateId ?? '') !== String(templateId)) return row;
    if (!row.isPlacementChecked) return row;
    return { ...row, templateVariables: { ...templateVariables } };
  });
}

export function applyNativeMainImageToPlacements(
  current: UnifiedPlacementAssetFormRow[],
  channelGroups: UnifiedDisplayChannelGroup[],
  templateId: string,
  templateVariables: Record<string, unknown>,
  mainImageUrl: string,
  dims: { width: number; height: number },
): { placementAssets: UnifiedPlacementAssetFormRow[]; newEnabledPlacementIds: string[] } {
  const matches = findPlacementsMatchingImageRatio(channelGroups, dims.width, dims.height);
  const matchedIds = new Set(matches.map(m => String(m.placement.placementId)));
  const tid = String(templateId);
  const next = [...current];

  // Same-template rows that no longer match this main image must not stay selected (was additive on image change).
  for (let i = 0; i < next.length; i++) {
    const row = next[i];
    if (String(row.templateId ?? '') !== tid) continue;
    const pid = String(row.placementId ?? '');
    if (!pid || matchedIds.has(pid)) continue;
    next[i] = {
      ...row,
      isPlacementChecked: false,
      assetUrl: '',
      aspectRatio: undefined,
      mainImageWidth: undefined,
      mainImageHeight: undefined,
      templateVariables: {},
    };
  }

  const touched: string[] = [];
  for (const { placement, matchedAspectLabel } of matches) {
    const placementId = String(placement.placementId);
    const idx = next.findIndex(a => String(a.placementId) === placementId);
    if (idx >= 0 && next[idx].isPlacementChecked === false) continue;

    touched.push(placementId);
    const row: UnifiedPlacementAssetFormRow = {
      ...(idx >= 0 ? next[idx] : {}),
      placementId,
      assetUrl: mainImageUrl,
      aspectRatio: matchedAspectLabel,
      templateId,
      templateVariables: { ...templateVariables },
      isPlacementChecked: true,
      mainImageWidth: dims.width,
      mainImageHeight: dims.height,
    };
    if (idx >= 0) next[idx] = row;
    else next.push(row);
  }
  return { placementAssets: next, newEnabledPlacementIds: touched };
}
