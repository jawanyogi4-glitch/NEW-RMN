import type { ReactNode } from 'react';
import type { UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  UnifiedDisplayChannelGroup,
  UnifiedDisplayPlacementEntry,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';

export { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';

export function isUnifiedPlacementRowChecked(row: UnifiedPlacementAssetFormRow | undefined): boolean {
  if (!row) return false;
  if (row.isPlacementChecked === false) return false;
  if (row.isPlacementChecked === true) return true;
  const url = typeof row.assetUrl === 'string' ? row.assetUrl.trim() : '';
  return url.length > 0;
}

/** For validation / “missing placements” lists: unchecked, or checked but no asset URL. */
export function isUnifiedPlacementRowMissingAsset(row: UnifiedPlacementAssetFormRow | undefined): boolean {
  const hasUrl = typeof row?.assetUrl === 'string' && row.assetUrl.trim().length > 0;
  const checked = row != null && (row.isPlacementChecked === true || (row.isPlacementChecked !== false && hasUrl));
  return !checked || !hasUrl;
}

export function buildUnifiedCreativePlacementRowMap(
  assets: UnifiedPlacementAssetFormRow[],
): Map<string, UnifiedPlacementAssetFormRow> {
  const m = new Map<string, UnifiedPlacementAssetFormRow>();
  for (const a of assets) {
    if (a?.placementId == null) continue;
    const key = String(a.placementId).trim();
    if (!key) continue;
    m.set(key, a);
  }
  return m;
}

export type UnifiedCreativePlacementAssetThumbnailMode = 'image' | 'audio' | 'video';

export type UnifiedCreativePlacementSelectionProps = {
  channelGroups: Array<UnifiedDisplayChannelGroup>;
  placementAssets: UnifiedPlacementAssetFormRow[];
  notesActionEnabled?: boolean;
  placementAssetThumbnailMode?: UnifiedCreativePlacementAssetThumbnailMode;
  /** When true, only one placement may be explicitly selected; other rows are disabled until cleared. */
  exclusiveSinglePlacementSelection?: boolean;
  /** Template-linked placement ids; when set, selection is read-only (visibility-only for other rows). */
  lockedPlacementIds?: ReadonlySet<string>;
  /** Hides the grey thumbnail cell when there is no asset URL (e.g. native templates manage placements). */
  hideEmptyPlacementThumbnail?: boolean;
  /** Overrides the default ClipboardPenLine icon shown in the per-placement action button. */
  placementActionIcon?: ReactNode;
  /**
   * Icon rendered in the thumbnail cell when a placement has a linked asset URL. When provided
   * the image/video thumbnail is replaced by this icon (e.g. a code or link icon for HTML5 / 3rd party tabs).
   */
  placementLinkedIcon?: ReactNode;
  /**
   * Per-placement control of the action button. When provided it takes precedence over
   * `notesActionEnabled` for each row. Return true to show the button for that placement.
   */
  getPlacementActionEnabled?: (asset: UnifiedPlacementAssetFormRow | undefined) => boolean;
  /** Channel codes that do not support this creative type. Placements in these channels are disabled. */
  unsupportedChannelCodes?: ReadonlySet<string>;
  /** Label shown in the placement row for unsupported channels (e.g. "No HTML5", "No 3pUrl"). */
  unsupportedLabel?: string;
  onNotesClick?: (placement: UnifiedDisplayPlacementEntry) => void;
  onChannelToggle?: (dspChannelCode: string, isChecked?: boolean) => void;
  onPlacementCheck?: (placement: UnifiedDisplayPlacementEntry, isChecked?: boolean) => void;
  onPlacementAssetImageClick?: (assetUrl: string) => void;
};

export type UnifiedCreativePlacementChannelAccordionTitleProps = {
  item: UnifiedDisplayChannelGroup;
  channelChecked: boolean;
  channelSwitchDisabled?: boolean;
  onChannelToggle?: (dspChannelCode: string, isChecked?: boolean) => void;
};

export type UnifiedCreativePlacementRowProps = {
  item: UnifiedDisplayPlacementEntry;
  asset?: UnifiedPlacementAssetFormRow;
  placementChecked: boolean;
  showAssetWarning?: boolean;
  placementCheckboxDisabled?: boolean;
  isEditable?: boolean;
  unsupportedLabel?: string;
  placementAssetThumbnailMode?: UnifiedCreativePlacementAssetThumbnailMode;
  hideEmptyPlacementThumbnail?: boolean;
  placementActionIcon?: ReactNode;
  placementLinkedIcon?: ReactNode;
  onPlacementCheck?: (placement: UnifiedDisplayPlacementEntry, isChecked?: boolean) => void;
  onNotesClick?: (placement: UnifiedDisplayPlacementEntry) => void;
  onPlacementAssetImageClick?: (assetUrl: string) => void;
};

export function filterUnifiedCreativePlacementChannelGroups(
  groups: Array<UnifiedDisplayChannelGroup>,
  query: string,
): Array<UnifiedDisplayChannelGroup> {
  const q = query.trim().toLowerCase();
  if (!q) return groups;

  const includes = (s: string | null | undefined) => (s ?? '').toLowerCase().includes(q);

  return groups
    .map(group => {
      if (includes(group.channelName) || includes(group.channelCode)) {
        return group;
      }
      const placements = group.placements.filter(
        p =>
          includes(p.placementName) ||
          includes(p.aspectRatio) ||
          p.aspectRatios.some(r => includes(r)) ||
          includes(p.dimensions),
      );
      if (placements.length === 0) return null;
      return { ...group, placements };
    })
    .filter((g): g is UnifiedDisplayChannelGroup => g != null);
}

export function parseUnifiedCreativePlacementDimensionSizes(raw?: string): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

const VIDEO_PATH_EXT = /\.(mp4|webm|mov|m4v|ogv|mkv)(\b|$)/i;
/** Use `<video>` for placement thumbs: explicit video mode, blob previews, or obvious file extensions. */
export function unifiedPlacementThumbnailUrlLooksLikeVideo(url: string): boolean {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('blob:')) return true;
  if (/^data:video\//i.test(trimmed)) return true;
  try {
    const { pathname } = new URL(trimmed);
    return VIDEO_PATH_EXT.test(pathname);
  } catch {
    const base = trimmed.split('?')[0];
    return VIDEO_PATH_EXT.test(base);
  }
}
