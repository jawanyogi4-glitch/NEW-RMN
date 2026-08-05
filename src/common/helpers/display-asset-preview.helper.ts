import { useMemo } from 'react';
import { EnumDisplayAssetType } from 'types';
import { detectImageUrlsFromCode } from '@/modules/social-campaign-forms/creative/helpers/unified-all-ad.helper';

const IMAGE_EXTENSION_RE = /\.(jpe?g|png|gif|webp|svg|avif)(\?|#|$)/i;
const MEDIA_EXTENSION_RE = /\.(jpe?g|png|gif|webp|svg|avif|mp4|m4v|webm|ogg|ogv|mov|m3u8|mpd|mp3|aac|wav|m4a)(\?|#|$)/i;

/** Filters URLs from detectImageUrlsFromCode to only those with a known image extension. */
function filterToImageUrls(urls: string[]): string[] {
  return urls.filter(u => IMAGE_EXTENSION_RE.test(u.split(/[?#]/)[0]));
}

export const DISPLAY_HTML_ASSET_TYPES = new Set<string>([
  EnumDisplayAssetType.HtmlCode,
  EnumDisplayAssetType.HtmlZip,
  EnumDisplayAssetType.ThirdPartyTag,
]);

export function isDisplayHtmlAssetType(assetType: string | null | undefined): boolean {
  return !!assetType && DISPLAY_HTML_ASSET_TYPES.has(assetType);
}

/**
 * Resolves a preview image URL from a display creative asset (synchronous).
 * - HtmlCode / ThirdPartyTag: extracts the first image src found in the content
 * - HtmlZip: returns backupImageUrl if present, otherwise null
 * - NormalAsset / regular URL: returns assetUrl as-is
 */
export function resolveDisplayAssetPreviewImage(
  assetUrl: string | null | undefined,
  assetType: EnumDisplayAssetType | string | null | undefined,
  backupImageUrl?: string | null,
): string | null {
  const url = assetUrl?.trim() ?? '';
  if (!url) return null;

  if (assetType === EnumDisplayAssetType.HtmlCode || assetType === EnumDisplayAssetType.ThirdPartyTag) {
    return filterToImageUrls(detectImageUrlsFromCode(url))[0] ?? null;
  }

  if (assetType === EnumDisplayAssetType.HtmlZip) {
    return backupImageUrl?.trim() || null;
  }

  if (assetType == null) {
    // assetType unavailable — infer from content
    const contentType = detectDisplayContentType(url);
    if (contentType === 'html') {
      return filterToImageUrls(detectImageUrlsFromCode(url))[0] ?? null;
    }
    if (contentType === 'zip') {
      return backupImageUrl?.trim() || null;
    }
    // 'media': URL has no HTML/ZIP indicators. If backupImageUrl is present the caller knows
    // this is a display creative — use it rather than attempting to render the raw asset URL.
    if (backupImageUrl?.trim()) return backupImageUrl.trim();
    // No backup image: only return URL if it has a known media extension.
    // Prevents ZIP/binary asset URLs without file extensions from leaking into <img>.
    const path = url.split(/[?#]/)[0];
    if (!MEDIA_EXTENSION_RE.test(path)) return null;
  }

  return url;
}

/**
 * Hook wrapping resolveDisplayAssetPreviewImage with memoisation.
 * Returns { previewImageUrl, isDisplayHtmlType }.
 */
export function useDisplayAssetPreview(
  assetUrl: string | null | undefined,
  assetType: EnumDisplayAssetType | string | null | undefined,
  backupImageUrl?: string | null,
): { previewImageUrl: string | null; isDisplayHtmlType: boolean } {
  const isDisplayHtmlType = isDisplayHtmlAssetType(assetType);

  const previewImageUrl = useMemo(
    () => resolveDisplayAssetPreviewImage(assetUrl, assetType, backupImageUrl),
    [assetUrl, assetType, backupImageUrl],
  );

  return { previewImageUrl, isDisplayHtmlType };
}

/**
 * Detects whether a raw src string is HTML/tag content or a ZIP URL
 * (cases where passing it directly to <img> would distort the preview).
 * Used by presentational components that receive only the raw string.
 */
export function detectDisplayContentType(src: string | null | undefined): 'html' | 'zip' | 'media' {
  const s = src?.trim() ?? '';
  if (!s) return 'media';
  if (s.startsWith('<')) return 'html';
  const path = s.split(/[?#]/)[0].toLowerCase();
  if (path.endsWith('.zip')) return 'zip';
  return 'media';
}

/**
 * For components that receive only a raw src string (no assetType):
 * - HTML/tag content → extracts first image URL, or null if none
 * - ZIP URL → null (cannot extract inline)
 * - Regular media URL → returns src unchanged
 *
 * Returns { previewSrc, isDisplayContent } so callers can show a placeholder
 * when previewSrc is null but isDisplayContent is true.
 */
export function resolveRawSrcPreview(src: string | null | undefined): {
  previewSrc: string | null;
  isDisplayContent: boolean;
} {
  const s = src?.trim() ?? '';
  if (!s) return { previewSrc: null, isDisplayContent: false };
  const contentType = detectDisplayContentType(s);
  if (contentType === 'html') {
    const images = filterToImageUrls(detectImageUrlsFromCode(s));
    return { previewSrc: images[0] ?? null, isDisplayContent: true };
  }
  if (contentType === 'zip') {
    return { previewSrc: null, isDisplayContent: true };
  }
  return { previewSrc: s, isDisplayContent: false };
}
