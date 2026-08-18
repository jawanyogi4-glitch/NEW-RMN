import React from 'react';
import { HierarchicalMediaPlanAdItem, HierarchicalMediaPlanCreative } from 'types';
import { resolveDisplayAssetPreviewImage, isDisplayHtmlAssetType } from '@/common/helpers/display-asset-preview.helper';
import { CopyIcon } from '@/lib/icons';
import { formatMediaPlanDisplayValue, truncateString } from '@/common/helpers';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import ExpandableList from '../components/expandable-list.component';
import { PlacementPreviewSection } from '../components/placement-preview-section.component';
import styles from '../styles/publish-media-plan.module.scss';
import { extractMediaUrlFromPlanArrayItem } from './media-plan-url.helper';

export { extractMediaUrlFromPlanArrayItem } from './media-plan-url.helper';

const isNewEntity = (effectiveStatus: string | null | undefined): boolean => effectiveStatus === 'ADDED';

export interface DspTranslation {
  key: string;
  value: any;
  type: string;
  valueType: string;
}

const camelCaseToReadable = (str: string): string => {
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, match => match.toUpperCase())
    .trim();
};

const isUrl = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

/** True for direct media file URLs or signed asset URLs (not landing pages like trycarter.com). */
const isLikelyMediaAssetUrl = (value: string): boolean => {
  if (!isUrl(value)) return false;
  const pathOnly = value.split(/[?#]/)[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|svg|mp4|webm|m4v|mov|mp3|mpeg|m3u8)(\?|#|$)/i.test(pathOnly)) return true;
  if (value.includes('rmn-sign=')) return true;
  return false;
};

const walkJsonCollectMediaUrls = (node: unknown, out: string[], seen: Set<string>, depth: number, maxDepth: number) => {
  if (depth > maxDepth || node == null) return;
  if (typeof node === 'string') {
    const s = node.trim();
    if (s && !seen.has(s) && isLikelyMediaAssetUrl(s)) {
      seen.add(s);
      out.push(s);
    }
    return;
  }
  if (Array.isArray(node)) {
    node.forEach(item => walkJsonCollectMediaUrls(item, out, seen, depth + 1, maxDepth));
    return;
  }
  if (typeof node === 'object') {
    Object.values(node as Record<string, unknown>).forEach(v =>
      walkJsonCollectMediaUrls(v, out, seen, depth + 1, maxDepth),
    );
  }
};

/** Collects image/video/audio URLs nested in dspTranslations / metadata (e.g. future TikTok keys). */
const collectMediaUrlsFromCreativeDeep = (creative: HierarchicalMediaPlanCreative): string[] => {
  const out: string[] = [];
  const seen = new Set<string>();
  walkJsonCollectMediaUrls(creative?.dspTranslations, out, seen, 0, 10);
  walkJsonCollectMediaUrls(creative?.metadata, out, seen, 0, 10);
  walkJsonCollectMediaUrls(creative?.nativeCards, out, seen, 0, 6);
  creative?.carouselCards?.forEach(c => walkJsonCollectMediaUrls(c, out, seen, 0, 4));
  return out;
};

const renderMediaPlanUrlArrayValue = (items: unknown[]): React.ReactNode => {
  const urls = items
    .map(extractMediaUrlFromPlanArrayItem)
    .filter((url): url is string => Boolean(url));
  if (urls.length !== items.length) return null;
  return (
    <div className={styles.media_url_list}>
      {urls.map((url, index) => (
        <React.Fragment key={`${index}-${url}`}>{formatUrlValue(url)}</React.Fragment>
      ))}
    </div>
  );
};

const renderMediaPlanArrayFieldValue = (items: unknown[], maxInitialItems = 1): React.ReactNode => {
  const urlList = renderMediaPlanUrlArrayValue(items);
  if (urlList) return urlList;
  return <ExpandableList items={items} formatItem={formatMediaPlanDisplayValue} maxInitialItems={maxInitialItems} />;
};

export const formatUrlValue = (value: string): React.ReactNode => {
  if (!value || typeof value !== 'string') return value;

  const handleCopyClick = async () => {
    try {
      if (value) {
        await navigator.clipboard.writeText(value);
        showAlert({ title: 'URL is copied to clipboard', variant: 'info' });
      }
    } catch (error) {
      logger.error('Failed to copy text to clipboard:', error);
    }
  };

  try {
    const url = new URL(value);
    return (
      <div className={styles.row_wrapper}>
        <a href={url.href} target="_blank" rel="noopener noreferrer" className={styles.url_wrapper} title={url.href}>
          {truncateString(url.href)}
        </a>
        <CopyIcon size={14} onClick={handleCopyClick} />
      </div>
    );
  } catch {
    return value;
  }
};

export const isPlacementLikeItem = (item: unknown): boolean => {
  return Boolean(
    item &&
      typeof item === 'object' &&
      ((item as Record<string, unknown>).placementName || (item as Record<string, unknown>).name),
  );
};

export type PlacementSlideMeta = {
  title: string;
  subtitle: string;
  imageUrl?: string;
  aspectRatio?: string;
};

const pushPlacementSizerToken = (out: string[], seen: Set<string>, raw: unknown) => {
  if (raw == null || raw === '') return;
  if (Array.isArray(raw)) {
    raw.forEach(item => pushPlacementSizerToken(out, seen, item));
    return;
  }
  const s = String(raw).trim();
  if (!s || s === '—' || seen.has(s)) return;
  seen.add(s);
  out.push(s);
};

/** e.g. `1080×1080`, `1080x1080`, includes compound strings from APIs. */
const DIMENSION_LIKE_LABEL_RE = /\d\s*[x×]\s*\d/i;

function isDimensionLikeSizerLabel(label: string): boolean {
  const s = label.trim();
  return s.length > 0 && DIMENSION_LIKE_LABEL_RE.test(s);
}

/** Standalone ratio chip like `1:1` / `16:9` — hide when real pixel dimensions exist. */
function isPureAspectRatioSizerLabel(label: string): boolean {
  return /^\s*\d+\s*:\s*\d+\s*$/.test(label.trim());
}

/** When we have WxH labels, omit redundant ratio-only chips (same UI slot as pixel size). */
function preferDimensionSizerLabels(labels: string[]): string[] {
  const hasDimension = labels.some(isDimensionLikeSizerLabel);
  if (!hasDimension) return labels;
  return labels.filter(l => !isPureAspectRatioSizerLabel(l));
}

/**
 * Maps `W:H` (integer) to a representative `W×H` label using a 1080px long-edge convention
 * (e.g. `16:9` → `1920×1080`, `9:16` → `1080×1920`). Only used when APIs omit pixel sizes.
 */
function aspectRatioLabelToRepresentativeWxh(label: string): string | undefined {
  const m = label.trim().match(/^(\d+)\s*:\s*(\d+)$/);
  if (!m) return undefined;
  const w = Number(m[1]);
  const h = Number(m[2]);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return undefined;
  const longEdge = 1080;
  if (w >= h) {
    const height = longEdge;
    const width = Math.round((height * w) / h);
    return `${width}×${height}`;
  }
  const width = longEdge;
  const height = Math.round((width * h) / w);
  return `${width}×${height}`;
}

/** Drops redundant ratio chips when WxH exists, then converts remaining `a:b` tokens to representative WxH. */
function finalizePlacementSizerLabels(labels: string[]): string[] {
  const preferred = preferDimensionSizerLabels(labels);
  const seen = new Set<string>();
  const result: string[] = [];
  preferred.forEach(l => {
    const next = isPureAspectRatioSizerLabel(l) ? aspectRatioLabelToRepresentativeWxh(l) ?? l : l;
    if (!seen.has(next)) {
      seen.add(next);
      result.push(next);
    }
  });
  return result;
}

/**
 * Unique placement size labels for creative summary chips: pixel-style `WxH` when present;
 * integer aspect-only tokens (`16:9`) become representative `WxH` when no dimensions exist.
 */
export const extractPlacementSizerLabelsFromCreative = (
  creative: HierarchicalMediaPlanCreative,
  slides?: PlacementSlideMeta[],
): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];

  pushPlacementSizerToken(out, seen, creative?.sizes);

  creative?.placementAssets?.forEach(asset => {
    if (!asset) return;
    pushPlacementSizerToken(out, seen, asset.dimensions);
    pushPlacementSizerToken(out, seen, asset.creativeSize);
    pushPlacementSizerToken(out, seen, asset.sizes);
    pushPlacementSizerToken(out, seen, asset.aspectRatio);
    pushPlacementSizerToken(out, seen, asset.aspectRatios);
  });

  if (!out.length && slides?.length) {
    slides.forEach(slide => {
      const countBefore = out.length;
      const sub = slide.subtitle?.trim();
      if (sub && sub !== '—') {
        const segments = sub
          .split('·')
          .map(part => part.trim())
          .filter(Boolean);
        const dimensionSegments = segments.filter(isDimensionLikeSizerLabel);
        const toPush = dimensionSegments.length ? dimensionSegments : segments;
        toPush.forEach(seg => pushPlacementSizerToken(out, seen, seg));
      }
      if (out.length === countBefore) {
        pushPlacementSizerToken(out, seen, slide.aspectRatio);
      }
    });
  }

  return finalizePlacementSizerLabels(out);
};

function firstDimensionSegmentFromSubtitle(subtitle: string): string | undefined {
  const s = subtitle?.trim();
  if (!s || s === '—') return undefined;
  for (const part of s
    .split('·')
    .map(p => p.trim())
    .filter(Boolean)) {
    if (isDimensionLikeSizerLabel(part)) return part.trim();
  }
  return undefined;
}

/** Normalize `300x250` / `300 x 250` display to `300×250`. */
function normalizeDimensionLabel(segment: string): string {
  return segment.replace(/(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)/, (_, a, b) => `${a}×${b}`);
}

/**
 * Secondary line under each placement preview card: prefers pixel `W×H` from API copy over
 * aspect ratio (`1:1`), matching publish summary chips.
 */
export function resolvePlacementSlideFooterLabel(slide: PlacementSlideMeta): string {
  const sub = slide.subtitle?.trim();
  const dimSeg = sub && sub !== '—' ? firstDimensionSegmentFromSubtitle(sub) : undefined;
  if (dimSeg) return normalizeDimensionLabel(dimSeg);

  const ar = slide.aspectRatio?.trim();
  if (ar && isPureAspectRatioSizerLabel(ar)) {
    const wxh = aspectRatioLabelToRepresentativeWxh(ar);
    if (wxh) return wxh;
  }

  if (sub && sub !== '—') {
    const segments = sub
      .split('·')
      .map(p => p.trim())
      .filter(Boolean);
    const withoutPureRatio = segments.filter(seg => !isPureAspectRatioSizerLabel(seg));
    if (withoutPureRatio.length) return withoutPureRatio.join(' · ');
    return sub;
  }

  return ar || '';
}

/**
 * CSS `aspect-ratio` value for placement thumbs (e.g. `300 / 250`). Prefers parsed `W×H` from
 * subtitle so companion `300×250` frames correctly; falls back to `W:H` ratio tokens.
 */
export function resolvePlacementSlideAspectCssValue(slide: PlacementSlideMeta): string | undefined {
  const sub = slide.subtitle?.trim();
  if (sub && sub !== '—') {
    for (const part of sub
      .split('·')
      .map(p => p.trim())
      .filter(Boolean)) {
      const m = part.match(/(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)/);
      if (m) return `${m[1]} / ${m[2]}`;
    }
  }
  const candidates = [slide.aspectRatio, sub?.split('·')[0]?.trim()].filter(Boolean) as string[];
  for (const c of candidates) {
    const m = c.trim().match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/);
    if (m) return `${m[1]} / ${m[2]}`;
  }
  return undefined;
}

/** Publish summary row for audio creatives (duration / skippable / companion), sourced from dspTranslations + metadata. */
export type AudioPlacementPublishMeta = {
  durationSeconds?: number;
  /** When set, shows Skippable vs Non-skippable chip (`skipAllowed` maps the same way as video). */
  skippable?: boolean;
  /** True when a companion image URL exists (per-DSP: `companionBanner`, `companionUrl`, or `supportingAssetUrl`). */
  hasCompanionBanner?: boolean;
};

const looksLikeHttpUrl = (value: string): boolean => {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const coercePositiveSeconds = (raw: unknown): number | undefined => {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const n = Math.round(raw);
    return n > 0 && n < 86400 ? n : undefined;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const n = Number(raw.trim());
    if (Number.isFinite(n)) {
      const r = Math.round(n);
      return r > 0 && r < 86400 ? r : undefined;
    }
  }
  return undefined;
};

/** Seconds for spot chip; treats large integers as milliseconds when they resolve to plausible seconds. */
const coerceDurationForSpotChip = (raw: unknown): number | undefined => {
  const direct = coercePositiveSeconds(raw);
  if (direct != null) return direct;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const n = raw;
    if (n >= 500 && n <= 86_400_000) {
      const fromMs = Math.round(n / 1000);
      const sec = coercePositiveSeconds(fromMs);
      if (sec != null) return sec;
    }
  }
  return undefined;
};

const coerceBooleanish = (raw: unknown): boolean | undefined => {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const v = raw.trim().toLowerCase();
    if (v === 'true' || v === 'yes' || v === '1') return true;
    if (v === 'false' || v === 'no' || v === '0') return false;
  }
  return undefined;
};

/**
 * Formats creative duration for the placement preview chip (e.g. `0:30 Spot`).
 */
export const formatAudioSpotChipLabel = (seconds: number): string => {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')} Spot`;
};

const DSP_DURATION_KEYS = [
  'duration',
  'audioDuration',
  'spotLength',
  'spotDuration',
  'adLength',
  'assetDuration',
  'totalDuration',
  'lengthInSeconds',
  'lengthInSec',
  'maxAdLength',
  'maxLengthInSec',
  'maxLengthInSeconds',
  'maxLength',
  'minDuration',
  'maxDuration',
  'durationMs',
  'lengthMs',
] as const;

const DSP_SKIP_KEYS_TRUE = ['skippable', 'skipAllowed', 'isSkippable', 'allowSkip', 'adSkippable'] as const;

/**
 * Reads audio spot metadata from hierarchical creative JSON for publish UI chips.
 * Sources (first match wins per field): `metadata`, `dspTranslations` (any JSON shape), `placementAssets`.
 */
export const extractAudioPlacementPublishMeta = (
  creative: HierarchicalMediaPlanCreative,
): AudioPlacementPublishMeta => {
  const meta: AudioPlacementPublishMeta = {};

  const takeDuration = (raw: unknown) => {
    if (meta.durationSeconds != null) return;
    const sec = coerceDurationForSpotChip(raw);
    if (sec != null) meta.durationSeconds = sec;
  };

  const takeSkippable = (raw: unknown) => {
    if (meta.skippable !== undefined) return;
    const b = coerceBooleanish(raw);
    if (b !== undefined) meta.skippable = b;
  };

  /** When API sends `nonSkippable: true`, treat as skippable false. */
  const takeNonSkippableFlag = (raw: unknown) => {
    if (meta.skippable !== undefined) return;
    const b = coerceBooleanish(raw);
    if (b !== undefined) meta.skippable = !b;
  };

  const takeCompanion = (raw: unknown) => {
    if (meta.hasCompanionBanner) return;
    if (typeof raw === 'string' && raw.trim() && looksLikeHttpUrl(raw.trim())) {
      meta.hasCompanionBanner = true;
    }
  };

  const applyKnownAudioFields = (o: Record<string, unknown>) => {
    for (const dk of DSP_DURATION_KEYS) {
      takeDuration(o[dk]);
    }
    for (const sk of DSP_SKIP_KEYS_TRUE) {
      takeSkippable(o[sk]);
    }
    takeNonSkippableFlag(o.nonSkippable);
    takeCompanion(o.companionBanner);
    takeCompanion(o.companionUrl);
    takeCompanion(o.supportingAssetUrl);
  };

  const visit = (node: unknown, depth: number) => {
    if (depth > 14 || node == null) return;
    if (Array.isArray(node)) {
      node.forEach(item => visit(item, depth + 1));
      return;
    }
    if (typeof node !== 'object') return;
    const o = node as Record<string, unknown>;

    applyKnownAudioFields(o);

    Object.values(o).forEach(v => visit(v, depth + 1));
  };

  visit(creative?.metadata, 0);

  const dspTranslations = (creative?.dspTranslations || []) as unknown[];
  dspTranslations.forEach(rawEntry => {
    let entry: unknown = rawEntry;
    if (typeof rawEntry === 'string') {
      const s = rawEntry.trim();
      if (!s || s === 'null') return;
      try {
        entry = JSON.parse(s) as unknown;
      } catch {
        visit(rawEntry, 0);
        return;
      }
    }

    const entryResolved = entry;
    if (entryResolved == null || typeof entryResolved !== 'object' || Array.isArray(entryResolved)) {
      visit(entryResolved, 0);
      return;
    }
    const t = entryResolved as Record<string, unknown>;
    const k = typeof t.key === 'string' ? t.key.trim() : '';
    const hasKeyedValue = k !== '' && Object.prototype.hasOwnProperty.call(t, 'value');

    if (hasKeyedValue) {
      if (DSP_DURATION_KEYS.includes(k as (typeof DSP_DURATION_KEYS)[number]) || k === 'duration') {
        takeDuration(t.value);
      }
      if (['skippable', 'skipAllowed', 'isSkippable', 'allowSkip', 'nonSkippable'].includes(k)) {
        if (k === 'nonSkippable') takeNonSkippableFlag(t.value);
        else takeSkippable(t.value);
      }
      if (k === 'companionBanner' || k === 'companionUrl' || k === 'supportingAssetUrl') takeCompanion(t.value);
      visit(t.value, 0);
    } else {
      visit(entryResolved, 0);
    }
  });

  creative?.placementAssets?.forEach(asset => {
    if (!asset) return;
    const row = asset as Record<string, unknown>;
    takeDuration(row.duration);
    takeSkippable(row.skippable);
    visit(asset, 0);
  });

  return meta;
};

/** DSP keys that carry the companion / supporting display image URL (order = precedence). */
const COMPANION_IMAGE_DSP_KEYS = ['companionBanner', 'companionUrl', 'supportingAssetUrl'] as const;

/**
 * First companion-banner image URL on the creative (`companionBanner`, `companionUrl`, or `supportingAssetUrl`).
 */
export const extractCompanionBannerImageUrl = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const tryUrl = (raw: unknown): string | undefined => {
    if (typeof raw === 'string' && raw.trim() && looksLikeHttpUrl(raw.trim())) return raw.trim();
    return undefined;
  };

  const dspTranslations = (creative?.dspTranslations || []) as DspTranslation[];
  for (const key of COMPANION_IMAGE_DSP_KEYS) {
    const t = dspTranslations.find(x => x.key === key);
    const u = tryUrl(t?.value);
    if (u) return u;
  }

  const meta = creative?.metadata as Record<string, unknown> | undefined;
  if (meta) {
    for (const key of COMPANION_IMAGE_DSP_KEYS) {
      const u = tryUrl(meta[key]);
      if (u) return u;
    }
  }

  return undefined;
};

const parseCompanionSizeBadgeFromUrl = (url: string): string | undefined => {
  try {
    const pathOnly = url.split(/[?#]/)[0];
    const file = pathOnly.split('/').pop() ?? '';
    const m = file.match(/(\d+)\s*[_x]\s*(\d+)/i);
    if (m) return `${m[1]}×${m[2]}`;
  } catch {
    /* ignore */
  }
  return undefined;
};

const formatCompanionDevicesLabel = (creative: HierarchicalMediaPlanCreative): string => {
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  const keys = ['targetingDeviceType', 'deviceType', 'devices'];
  for (const key of keys) {
    const t = dsp.find(x => x.key === key);
    const v = t?.value;
    if (v == null || v === '') continue;
    const parts = Array.isArray(v) ? v.map(String) : [String(v)];
    const mapped = parts.map(p => {
      const s = p.trim();
      if (s.toUpperCase() === 'PC') return 'Desktop';
      return s;
    });
    return mapped.join(', ');
  }
  return '—';
};

const formatCompanionAudioFormatLabel = (creative: HierarchicalMediaPlanCreative): string => {
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  const mime = dsp.find(x => x.key === 'mimeType')?.value;
  const segments: string[] = ['Audio'];
  if (typeof mime === 'string' && mime.includes('/')) {
    const sub = mime.split('/')[1]?.toLowerCase();
    if (sub === 'mpeg' || sub === 'mp3') segments.push('MP3');
    else if (sub) segments.push(sub.toUpperCase());
  }
  return segments.length > 1 ? segments.join(' / ') : 'Audio';
};

/**
 * Ordered dspTranslation keys that point at **media** (image / video / audio), not landing pages.
 * Excludes `globalUrl`, `landingPageUrl`, and `clickThroughUrl` — those are valid URLs but break
 * `<img src>` when used as a creative thumbnail (e.g. TikTok Native with no placementAssets).
 */
const DSP_TRANSLATION_MEDIA_PREVIEW_KEYS: readonly string[] = [
  'assetUrl',
  'mediaUrl',
  'companionBanner',
  'supportingAssetUrl',
  'content',
];

const isGenericFallbackSlide = (slides: PlacementSlideMeta[]): boolean =>
  slides.length === 1 && slides[0].title === 'Placement' && slides[0].subtitle === '—' && !slides[0].imageUrl;

function normalizePlacementId(raw: unknown): string | undefined {
  if (raw == null || raw === '') return undefined;
  const s = String(raw).trim();
  return s || undefined;
}

/** Registers placementId / groupId → human-readable name from nested JSON (metadata, dspTranslations, inventory). */
function tryRegisterPlacementName(o: Record<string, unknown>, out: Map<string, string>): void {
  const resolvedName =
    (typeof o.placementName === 'string' && o.placementName.trim()) ||
    (typeof o.placement_name === 'string' && o.placement_name.trim()) ||
    (typeof o.name === 'string' && o.name.trim()) ||
    '';

  if (!resolvedName) return;

  const ids = [
    normalizePlacementId(o.placementId),
    normalizePlacementId(o.placement_id),
    normalizePlacementId(o.groupId),
  ].filter(Boolean) as string[];

  for (const id of ids) {
    if (!out.has(id)) out.set(id, resolvedName);
  }
}

function collectPlacementIdNamePairsFromJson(node: unknown, out: Map<string, string>, depth = 0, maxDepth = 14): void {
  if (depth > maxDepth || node == null) return;
  if (Array.isArray(node)) {
    node.forEach(item => collectPlacementIdNamePairsFromJson(item, out, depth + 1, maxDepth));
    return;
  }
  if (typeof node === 'object') {
    const o = node as Record<string, unknown>;
    tryRegisterPlacementName(o, out);
    Object.values(o).forEach(v => collectPlacementIdNamePairsFromJson(v, out, depth + 1, maxDepth));
  }
}

/**
 * Builds a lookup from placement / inventory identifiers to display names for publish preview cards.
 * Merges creative + ad item metadata (placement rows often omit `placementName` on `placementAssets` only).
 */
export function buildPlacementNamesByIdForPublish(
  creative: HierarchicalMediaPlanCreative,
  adItem?: HierarchicalMediaPlanAdItem | null,
): Map<string, string> {
  const out = new Map<string, string>();
  collectPlacementIdNamePairsFromJson(creative?.metadata, out);
  collectPlacementIdNamePairsFromJson(creative?.dspTranslations, out);
  creative?.placementAssets?.forEach(a => {
    if (a && typeof a === 'object') tryRegisterPlacementName(a as Record<string, unknown>, out);
  });
  if (adItem) {
    collectPlacementIdNamePairsFromJson(adItem.metadata, out);
    collectPlacementIdNamePairsFromJson(adItem.dspTranslations, out);
    collectPlacementIdNamePairsFromJson(adItem.placement, out);
    collectPlacementIdNamePairsFromJson(adItem.targetingMetadata, out);
  }
  return out;
}

function resolveSlideTitleFromPlacementRow(
  row: Record<string, unknown>,
  index: number,
  placementNamesById?: Map<string, string>,
): string {
  const direct =
    (typeof row.placementName === 'string' && row.placementName.trim()) ||
    (typeof row.placement_name === 'string' && row.placement_name.trim()) ||
    (typeof row.name === 'string' && row.name.trim()) ||
    (typeof row.title === 'string' && row.title.trim()) ||
    (typeof row.label === 'string' && row.label.trim()) ||
    '';

  if (direct) return direct;

  const id =
    normalizePlacementId(row.placementId) ??
    normalizePlacementId(row.placement_id) ??
    normalizePlacementId(row.groupId);

  if (id && placementNamesById?.has(id)) {
    return placementNamesById.get(id)!;
  }

  return `Placement ${index + 1}`;
}

export type ExtractPlacementSlidesOptions = {
  placementNamesByPlacementId?: Map<string, string>;
};

/** Slides from placement asset rows (media optional — used when only placementId is present). */
const slidesFromPlacementAssetRows = (
  creative: HierarchicalMediaPlanCreative,
  placementNamesById?: Map<string, string>,
): PlacementSlideMeta[] | null => {
  const raw = creative?.placementAssets?.filter(Boolean);
  if (!raw?.length) return null;
  return raw.map((a, i) => {
    const row = a as Record<string, unknown>;
    const title = resolveSlideTitleFromPlacementRow(row, i, placementNamesById);
    const aspectParts = [
      row.dimensions,
      row.creativeSize,
      Array.isArray(row.sizes) ? (row.sizes as unknown[]).filter(Boolean).join(', ') : null,
      row.aspectRatio,
      Array.isArray(row.aspectRatios) ? (row.aspectRatios as unknown[]).filter(Boolean).join(' or ') : null,
    ].filter(Boolean);
    const subtitle = aspectParts.length ? aspectParts.join(' · ') : '—';
    const assetUrl = typeof a?.assetUrl === 'string' ? a.assetUrl.trim() : '';
    const resolvedImageUrl = resolveDisplayAssetPreviewImage(assetUrl, a?.assetType, a?.backupImageUrl) ?? undefined;
    return {
      title,
      subtitle,
      imageUrl: resolvedImageUrl,
      aspectRatio: typeof a?.aspectRatio === 'string' ? a.aspectRatio : undefined,
    };
  });
};

/** First image URL from creative.placementAssets (API may include extra fields at runtime). */
const slidesFromPlacementAssets = (
  creative: HierarchicalMediaPlanCreative,
  placementNamesById?: Map<string, string>,
): PlacementSlideMeta[] | null => {
  const raw = creative?.placementAssets?.filter((a): a is NonNullable<typeof a> => Boolean(a?.assetUrl));
  if (!raw?.length) return null;
  return raw.map((a, i) => {
    const row = a as Record<string, unknown>;
    const title = resolveSlideTitleFromPlacementRow(row, i, placementNamesById);
    const aspectParts = [
      row.dimensions,
      row.creativeSize,
      Array.isArray(row.sizes) ? (row.sizes as unknown[]).filter(Boolean).join(', ') : null,
      row.aspectRatio,
      Array.isArray(row.aspectRatios) ? (row.aspectRatios as unknown[]).filter(Boolean).join(' or ') : null,
    ].filter(Boolean);
    const subtitle = aspectParts.length ? aspectParts.join(' · ') : '—';
    return {
      title,
      subtitle,
      imageUrl: resolveDisplayAssetPreviewImage(a.assetUrl, a.assetType, a.backupImageUrl) ?? undefined,
      aspectRatio: typeof a.aspectRatio === 'string' ? a.aspectRatio : undefined,
    };
  });
};

/** Slides from offsite/native carousel rows in dspTranslations (e.g. TTD `imageUrl` + `headline` arrays, including empty `key`). */
const slidesFromDspCarouselNativeItems = (creative: HierarchicalMediaPlanCreative): PlacementSlideMeta[] | null => {
  const slides: PlacementSlideMeta[] = [];
  const dspTranslations = (creative?.dspTranslations || []) as DspTranslation[];

  dspTranslations.forEach(translation => {
    const { value } = translation;
    if (!Array.isArray(value)) return;
    value.forEach(item => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return;
      const row = item as Record<string, unknown>;
      const imageUrl = typeof row.imageUrl === 'string' ? row.imageUrl.trim() : '';
      if (!imageUrl || !isLikelyMediaAssetUrl(imageUrl)) return;
      const headline = typeof row.headline === 'string' ? row.headline.trim() : '';
      const description = typeof row.description === 'string' ? row.description.trim() : '';
      slides.push({
        title: headline || `Slide ${slides.length + 1}`,
        subtitle: description || '—',
        imageUrl,
      });
    });
  });

  return slides.length ? slides : null;
};

/** Slides built from TikTok-style `imageIds` (URLs) when `placementAssets` is empty. */
const slidesFromDspImageIds = (creative: HierarchicalMediaPlanCreative): PlacementSlideMeta[] | null => {
  const translations = (creative?.dspTranslations || []) as DspTranslation[];
  const entry = translations.find(t => t.key === 'imageIds');
  const arr = entry?.value;
  if (!Array.isArray(arr) || !arr.length) return null;
  const urls = arr.filter((item): item is string => typeof item === 'string' && isUrl(item));
  if (!urls.length) return null;
  return urls.map((url, i) => ({
    title: `Image ${i + 1}`,
    subtitle: '—',
    imageUrl: url,
  }));
};

/** Slides from GraphQL `carouselCards` / `nativeCards` / `productCard` when the API does not flatten into `placementAssets`. */
const slidesFromCarouselNativeProduct = (creative: HierarchicalMediaPlanCreative): PlacementSlideMeta[] | null => {
  const slides: PlacementSlideMeta[] = [];
  const raw = (creative?.carouselCards ?? []).filter(Boolean);
  const sorted = [...raw].sort(
    (a, b) => (a?.displayOrder ?? Number.MAX_SAFE_INTEGER) - (b?.displayOrder ?? Number.MAX_SAFE_INTEGER),
  );
  sorted.forEach((c, i) => {
    const url = typeof c?.assetUrl === 'string' ? c.assetUrl.trim() : '';
    if (!url) return;
    slides.push({
      title: (c?.headline && String(c.headline).trim()) || `Slide ${i + 1}`,
      subtitle: (c?.description && String(c.description).trim()) || '—',
      imageUrl: url,
    });
  });
  const nc = creative?.nativeCards;
  if (nc?.length) {
    nc.forEach((card, i) => {
      const url =
        (typeof card?.assetUrl === 'string' ? card.assetUrl.trim() : '') ||
        resolveNativeCardConfigMediaUrlFromCard(card, creative) ||
        '';
      if (!url) return;
      slides.push({
        title: card?.templateName?.trim() || card?.headline?.trim() || `Native card ${i + 1}`,
        subtitle: card?.headline?.trim() || card?.description?.trim() || '—',
        imageUrl: url,
      });
    });
  }
  const pc = creative?.productCard;
  if (pc && typeof pc.assetUrl === 'string' && pc.assetUrl.trim()) {
    slides.push({
      title: pc.name?.trim() || 'Product',
      subtitle: pc.description?.trim() || '—',
      imageUrl: pc.assetUrl.trim(),
    });
  }
  return slides.length ? slides : null;
};

const slidesFromDeepCollectedMedia = (creative: HierarchicalMediaPlanCreative): PlacementSlideMeta[] | null => {
  const urls = collectMediaUrlsFromCreativeDeep(creative);
  if (!urls.length) return null;
  return urls.map((url, i) => ({
    title: `Image ${i + 1}`,
    subtitle: '—',
    imageUrl: url,
  }));
};

/** Standalone creative asset URL from dspTranslations when there is no placement array. */
const extractStandaloneAssetUrlFromDspTranslations = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const translations = (creative?.dspTranslations || []) as DspTranslation[];
  for (const key of DSP_TRANSLATION_MEDIA_PREVIEW_KEYS) {
    const hit = translations.find(t => t.key === key && typeof t.value === 'string' && isUrl(t.value));
    if (hit && typeof hit.value === 'string') return hit.value;
  }
  const imageSlides = slidesFromDspImageIds(creative);
  return imageSlides?.[0]?.imageUrl;
};

/**
 * Resolves a preview image URL for a hierarchical creative: top-level assetUrl, then placementAssets,
 * then dspTranslation media fields (`assetUrl`, `content`, `imageIds`, etc.). Page URLs such as
 * `landingPageUrl` are intentionally ignored for thumbnails.
 */
export const resolveCreativePreviewAssetUrl = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const hasDisplayHtmlPlacements = creative?.placementAssets?.some(a => isDisplayHtmlAssetType(a?.assetType));
  const assetUrlCoveredByPlacements = Boolean(
    creative?.assetUrl && creative?.placementAssets?.some(a => a?.assetUrl === creative.assetUrl),
  );

  if (creative?.assetUrl && !hasDisplayHtmlPlacements && !assetUrlCoveredByPlacements) {
    const resolved = resolveDisplayAssetPreviewImage(creative.assetUrl, undefined, undefined);
    if (resolved) return resolved;
  }
  const assetPlacement = creative?.placementAssets?.find(a => a?.assetUrl);
  if (assetPlacement?.assetUrl) {
    const resolved = resolveDisplayAssetPreviewImage(assetPlacement.assetUrl, assetPlacement.assetType, assetPlacement.backupImageUrl);
    if (resolved) return resolved;
  }

  // Display HTML creatives (ZIP, Code, 3rd Party Tag) stop here.
  // DSP-translation and deep-walk fallbacks are not safe for these types —
  // they can return HTML/binary asset URLs that would render as broken images.
  if (hasDisplayHtmlPlacements) return undefined;

  const carouselFirst = creative?.carouselCards
    ?.map(c => (typeof c?.assetUrl === 'string' ? c.assetUrl.trim() : ''))
    .find(Boolean);
  if (carouselFirst) return carouselFirst;

  const nativeUrl =
    (typeof creative?.nativeCards?.[0]?.assetUrl === 'string' ? creative.nativeCards[0].assetUrl.trim() : '') ||
    resolveNativeCardsMediaPreviewUrl(creative);
  if (nativeUrl) return nativeUrl;

  const productUrl = typeof creative?.productCard?.assetUrl === 'string' ? creative.productCard.assetUrl.trim() : '';
  if (productUrl) return productUrl;

  const fromDsp = extractStandaloneAssetUrlFromDspTranslations(creative);
  if (fromDsp) return fromDsp;

  const deep = collectMediaUrlsFromCreativeDeep(creative);
  return deep[0];
};

/** All distinct preview media URLs for a creative (placement rows, dsp carousel, deep walk). */
export const resolveCreativePreviewMediaUrls = (creative: HierarchicalMediaPlanCreative): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (raw?: string | null) => {
    const url = raw?.trim();
    if (!url || seen.has(url)) return;
    seen.add(url);
    out.push(url);
  };

  (creative?.placementAssets ?? []).forEach(a => push(a?.assetUrl));
  extractPlacementSlidesFromCreative(creative).forEach(s => push(s.imageUrl));
  collectMediaUrlsFromCreativeDeep(creative).forEach(u => push(u));
  push(resolveCreativePreviewAssetUrl(creative));

  return out;
};

/** Carousel preview format for offsite channel-status UI (`NATIVE_VIDEO` → VIDEO). */
export const resolveOffsiteCreativePreviewFormat = (
  creative: {
    adType?: string | null;
    type?: string | null;
    dspTranslations?: HierarchicalMediaPlanCreative['dspTranslations'];
  },
  previewUrls: string[],
): 'IMAGE' | 'VIDEO' | 'AUDIO' => {
  const adType = String(creative?.adType ?? creative?.type ?? '')
    .trim()
    .toUpperCase();
  if (adType === 'VIDEO') return 'VIDEO';
  if (adType === 'AUDIO') return 'AUDIO';

  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  const nativeType = String(dsp.find(t => t.key === 'nativeType')?.value ?? '').toUpperCase();
  const subType = String(dsp.find(t => t.key === 'subType')?.value ?? '').toUpperCase();
  const format = String(dsp.find(t => t.key === 'format')?.value ?? '').toUpperCase();
  if (nativeType.includes('VIDEO') || subType.includes('VIDEO') || format.includes('VIDEO')) {
    return 'VIDEO';
  }

  const first = previewUrls[0];
  if (first) {
    const pathOnly = first.split(/[?#]/)[0].toLowerCase();
    if (/\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(pathOnly)) return 'VIDEO';
    if (/\.(mp3|mpeg|wav|ogg|m4a)(\?|#|$)/i.test(pathOnly)) return 'AUDIO';
  }

  return 'IMAGE';
};

/** Hierarchical API `type` may be `AUDIO`, `AUDIO (AUDIO_HOSTED)`, etc. */
export const isHierarchicalMediaPlanAudioCreative = (creative: HierarchicalMediaPlanCreative): boolean => {
  const t = creative?.type?.toUpperCase() ?? '';
  return t.includes('AUDIO');
};

/** Hierarchical `type` may be `NATIVE`, `NATIVE (…)`, etc. */
export const isHierarchicalMediaPlanNativeCreative = (creative: HierarchicalMediaPlanCreative): boolean => {
  const t = creative?.type?.toUpperCase() ?? '';
  return t.includes('NATIVE');
};

/** Hierarchical `type` may be `NATIVE (NATIVE_VIDEO)`, etc. */
export const isHierarchicalMediaPlanNativeVideoCreative = (creative: HierarchicalMediaPlanCreative): boolean => {
  const t = creative?.type?.toUpperCase() ?? '';
  return t.includes('NATIVE') && t.includes('VIDEO');
};

/**
 * When the media plan snapshot has no image URLs, use copy for a lightweight preview (e.g. TikTok Native).
 */
export const getHierarchicalCreativeCopyPreviewText = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  const adText = dsp.find(t => t.key === 'adText')?.value;
  if (typeof adText === 'string' && adText.trim()) return adText.trim();
  const primary = dsp.find(t => t.key === 'primaryText')?.value;
  if (typeof primary === 'string' && primary.trim()) return primary.trim();
  const headline = typeof creative?.headline === 'string' ? creative.headline.trim() : '';
  const desc = typeof creative?.description === 'string' ? creative.description.trim() : '';
  if (headline && desc) return `${headline} · ${desc}`;
  if (headline) return headline;
  if (desc) return desc;
  return undefined;
};

/** Derive carousel labels from dspTranslations placement-like arrays; enrich with placementAssets / fallback URLs. */
export const extractPlacementSlidesFromCreative = (
  creative: HierarchicalMediaPlanCreative,
  options?: ExtractPlacementSlidesOptions,
): PlacementSlideMeta[] => {
  const slides: PlacementSlideMeta[] = [];
  const seen = new Set<string>();

  const pushFromArray = (arr: unknown[]) => {
    arr.forEach((item, idx) => {
      if (!isPlacementLikeItem(item)) return;
      const row = item as Record<string, unknown>;
      const title = resolveSlideTitleFromPlacementRow(row, idx, options?.placementNamesByPlacementId);
      const aspectParts = [
        row.dimensions,
        row.creativeSize,
        Array.isArray(row.sizes) ? (row.sizes as unknown[]).filter(Boolean).join(', ') : null,
        row.aspectRatio,
        Array.isArray(row.aspectRatios) ? (row.aspectRatios as unknown[]).filter(Boolean).join(' or ') : null,
      ].filter(Boolean);
      const subtitle = aspectParts.length ? aspectParts.join(' · ') : '—';
      const imageUrl = typeof row.imageUrl === 'string' ? row.imageUrl : undefined;
      const aspectRatio = typeof row.aspectRatio === 'string' ? row.aspectRatio : undefined;
      const key = `${title}|${subtitle}`;
      if (!seen.has(key)) {
        seen.add(key);
        slides.push({ title, subtitle, imageUrl, aspectRatio });
      }
    });
  };

  const dspTranslations = (creative?.dspTranslations || []) as DspTranslation[];
  dspTranslations.forEach(translation => {
    const { key, value } = translation;
    if (key === 'placementAssets') return;
    if (Array.isArray(value) && value.some(isPlacementLikeItem)) {
      pushFromArray(value);
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.values(value).forEach(sub => {
        if (Array.isArray(sub) && sub.some(isPlacementLikeItem)) {
          pushFromArray(sub);
        }
      });
    }
  });

  if (slides.length === 0) {
    slides.push({ title: 'Placement', subtitle: '—' });
  }

  if (isGenericFallbackSlide(slides)) {
    const fromAssetRows = slidesFromPlacementAssetRows(creative, options?.placementNamesByPlacementId);
    if (fromAssetRows?.length) {
      const previewUrl = resolveCreativePreviewAssetUrl(creative);
      if (previewUrl && fromAssetRows.some(s => !s.imageUrl)) {
        return fromAssetRows.map(s => (s.imageUrl ? s : { ...s, imageUrl: previewUrl }));
      }
      return fromAssetRows;
    }
    const fromAssets = slidesFromPlacementAssets(creative, options?.placementNamesByPlacementId);
    if (fromAssets?.length) {
      return fromAssets;
    }
    const fromImageIds = slidesFromDspImageIds(creative);
    if (fromImageIds?.length) {
      return fromImageIds;
    }
    const fromDspCarousel = slidesFromDspCarouselNativeItems(creative);
    if (fromDspCarousel?.length) {
      return fromDspCarousel;
    }
    const fromCards = slidesFromCarouselNativeProduct(creative);
    if (fromCards?.length) {
      return fromCards;
    }
    const fromDeepSlides = slidesFromDeepCollectedMedia(creative);
    if (fromDeepSlides?.length) {
      return fromDeepSlides;
    }
  }

  const previewUrl = resolveCreativePreviewAssetUrl(creative);
  if (previewUrl && slides.some(s => !s.imageUrl)) {
    return slides.map(s => (s.imageUrl ? s : { ...s, imageUrl: previewUrl }));
  }

  return slides;
};

/** Full companion-banner panel below audio placement preview (image + summary grid). */
export type AudioCompanionBannerSectionModel = {
  imageUrl: string;
  /** Pill next to section title (parsed from filename when possible, else standard display size). */
  sizeBadge: string;
  companionSizeDisplay: string;
  format: string;
  duration: string;
  placements: string;
  devices: string;
  skipType: string;
};

const summarizePlacementsLineForCompanion = (creative: HierarchicalMediaPlanCreative): string => {
  const slides = extractPlacementSlidesFromCreative(creative, {
    placementNamesByPlacementId: buildPlacementNamesByIdForPublish(creative),
  });
  const titles = Array.from(new Set(slides.map(s => s.title.trim()).filter(Boolean)));
  const onlyNumericPlacement = titles.every(t => /^Placement\s*\d+$/i.test(t));
  if (onlyNumericPlacement && slides.length > 0) {
    return `Audio · ${slides.length} placement${slides.length === 1 ? '' : 's'}`;
  }
  if (titles.length === 0 || (titles.length === 1 && titles[0] === 'Placement')) {
    return 'Audio & Podcast Streams';
  }
  return titles.join(', ');
};

/**
 * Builds labels for the companion banner summary card; returns `null` when there is no companion image URL.
 */
export const buildAudioCompanionBannerSectionModel = (
  creative: HierarchicalMediaPlanCreative,
  publishMeta: AudioPlacementPublishMeta,
  resolvedDurationSeconds?: number,
): AudioCompanionBannerSectionModel | null => {
  const imageUrl = extractCompanionBannerImageUrl(creative);
  if (!imageUrl) return null;

  const dimBadge = parseCompanionSizeBadgeFromUrl(imageUrl);
  const sizeBadge = dimBadge ?? '300×250';
  const companionSizeDisplay = `${sizeBadge} Display`;

  const sec = resolvedDurationSeconds ?? publishMeta.durationSeconds;
  const duration = sec != null && sec > 0 ? `${Math.round(sec)} seconds` : '—';

  const skipType = publishMeta.skippable === undefined ? '—' : publishMeta.skippable ? 'Skippable' : 'Non-skippable';

  return {
    imageUrl,
    sizeBadge,
    companionSizeDisplay,
    format: formatCompanionAudioFormatLabel(creative),
    duration,
    placements: summarizePlacementsLineForCompanion(creative),
    devices: formatCompanionDevicesLabel(creative),
    skipType,
  };
};

type GetCreativeFieldsOptions = {
  /** When true, skip fields that would render placement previews (handled by carousel elsewhere). */
  omitPlacementEmbeds?: boolean;
};

/**
 * DSP field list for creatives. Pass `omitPlacementEmbeds` for the expanded detail panel so placement
 * UI is not duplicated inline.
 */
export const getCreativeFields = (
  creative: HierarchicalMediaPlanCreative,
  options?: GetCreativeFieldsOptions,
): { label: string; value: React.ReactNode }[] => {
  const omitPlacement = options?.omitPlacementEmbeds ?? false;

  if (!creative?.dspTranslations) return [];

  const dspTranslations = (creative.dspTranslations || []) as DspTranslation[];
  const fields: { label: string; value: React.ReactNode }[] = [];

  dspTranslations.forEach(translation => {
    const { key, value, valueType } = translation;
    if (value !== undefined && value !== null && value !== '') {
      if (key === 'items') {
        return;
      }

      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        Object.keys(value).forEach(subKey => {
          const subValue = value[subKey];
          const subLabel = camelCaseToReadable(subKey);

          let displayValue: React.ReactNode =
            subValue === null || subValue === undefined || subValue === '' ? '-' : subValue;

          if (typeof subValue === 'string' && isUrl(subValue)) {
            displayValue = formatUrlValue(subValue);
          } else if (Array.isArray(subValue)) {
            if (subValue.length === 0) {
              displayValue = '-';
            } else {
              const isPlacementArray = subValue.some(isPlacementLikeItem);
              if (isPlacementArray) {
                if (omitPlacement) {
                  return;
                }
                displayValue = (
                  <PlacementPreviewSection items={subValue} showNewBadge={isNewEntity(creative?.effectiveStatus)} />
                );
              } else {
                displayValue = renderMediaPlanArrayFieldValue(subValue, 1);
              }
            }
          } else if (displayValue !== '-') {
            displayValue = formatMediaPlanDisplayValue(displayValue);
          }

          fields.push({
            label: `${subLabel}:`,
            value: displayValue,
          });
        });
      } else {
        const label = camelCaseToReadable(key);
        let formattedValue: React.ReactNode = value;

        if (Array.isArray(value)) {
          if (value.length === 0 || value.every((v: any) => v === '' || v == null)) {
            formattedValue = '-';
          } else {
            const isPlacementArray = value.some(isPlacementLikeItem);
            if (isPlacementArray) {
              if (omitPlacement) {
                return;
              }
              formattedValue = (
                <PlacementPreviewSection items={value} showNewBadge={isNewEntity(creative?.effectiveStatus)} />
              );
            } else if (key === 'imageIds') {
              formattedValue = value.map(imageId => formatUrlValue(imageId as string));
            } else {
              formattedValue = renderMediaPlanArrayFieldValue(value, 1);
            }
          }
        } else if (valueType === 'BOOLEAN' || typeof value === 'boolean') {
          formattedValue = value ? 'Yes' : 'No';
        } else if (valueType === 'URL' || (typeof value === 'string' && isUrl(value))) {
          formattedValue = formatUrlValue(value);
        } else {
          formattedValue = formatMediaPlanDisplayValue(value);
        }

        fields.push({
          label: `${label}:`,
          value: formattedValue,
        });
      }
    }
  });

  return fields;
};

/** Detail rows whose values should match placement preview dimensions when placement metadata exists. */
const DETAIL_SIZE_FIELD_LABEL_RE = /^(layout|sizes|dimensions|creative size|dimension|placement dimensions)$/i;

export const getCreativeDetailFields = (creative: HierarchicalMediaPlanCreative) => {
  const base = getCreativeFields(creative, { omitPlacementEmbeds: true });
  const slides = extractPlacementSlidesFromCreative(creative, {
    placementNamesByPlacementId: buildPlacementNamesByIdForPublish(creative),
  });
  const footerLabels = slides
    .map(s => resolvePlacementSlideFooterLabel(s))
    .map(l => l.trim())
    .filter(l => l.length > 0 && l !== '—');
  const uniqueFooters = Array.from(new Set(footerLabels));
  if (!uniqueFooters.length) return base;

  return base.map(row => {
    const labelCore = row.label.replace(/:\s*$/, '').trim();
    if (!DETAIL_SIZE_FIELD_LABEL_RE.test(labelCore)) return row;
    return { ...row, value: uniqueFooters.join(', ') };
  });
};

/** Normalized native card for media-plan publish detail UI. */
export type NativeMediaPlanCardView = {
  cardIndex: number;
  label: string;
  templateType: string;
  headline?: string;
  description?: string;
  assetUrl?: string;
  destinationUrl?: string;
  callToAction?: string;
  variables?: Array<{ name: string; value?: string }>;
};

export type NativeMediaPlanCardsResult = {
  leadCard: NativeMediaPlanCardView | null;
  generalCards: NativeMediaPlanCardView[];
};

const isLeadTemplateType = (raw: string | null | undefined): boolean =>
  String(raw ?? '')
    .trim()
    .toUpperCase() === 'LEAD';

const trimOrUndefined = (raw: unknown): string | undefined => {
  if (raw == null) return undefined;
  const s = String(raw).trim();
  return s || undefined;
};

const readMetadataField = (metadata: unknown, key: string): string | undefined => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return undefined;
  return trimOrUndefined((metadata as Record<string, unknown>)[key]);
};

const isDspCarouselItem = (item: unknown): item is Record<string, unknown> =>
  Boolean(item && typeof item === 'object' && !Array.isArray(item));

const hasDspCarouselItemShape = (item: Record<string, unknown>): boolean =>
  Object.keys(item).some(k => k.startsWith('creative_item_') || k === 'creative_primaryText');

const resolveCreativeLevelCallToAction = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const fromTop = trimOrUndefined(creative?.callToAction);
  if (fromTop) return fromTop;
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  for (const key of ['callToActionName', 'callToAction']) {
    const hit = dsp.find(t => t.key === key);
    const v = trimOrUndefined(hit?.value);
    if (v) return v;
  }
  return undefined;
};

const resolveCreativeLevelDestinationUrl = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const fromTop = trimOrUndefined(creative?.destinationUrl);
  if (fromTop) return fromTop;
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  for (const key of ['globalUrl', 'landingPageUrl']) {
    const hit = dsp.find(t => t.key === key);
    const v = trimOrUndefined(hit?.value);
    if (v) return v;
  }
  return undefined;
};

const nativeCardHasUsableData = (card: NonNullable<HierarchicalMediaPlanCreative['nativeCards']>[number]): boolean => {
  if (!card) return false;
  if (trimOrUndefined(card.headline) || trimOrUndefined(card.description) || trimOrUndefined(card.assetUrl)) {
    return true;
  }
  const cfg = card.nativeCardConfig;
  if (cfg?.variables?.some(v => trimOrUndefined(v?.name) || trimOrUndefined(v?.value))) return true;
  if (readMetadataField(card.metadata, 'destinationUrl') || readMetadataField(card.metadata, 'callToAction')) {
    return true;
  }
  return false;
};

const readNativeCardConfigVariable = (
  variables: Array<{ name: string; value?: string }> | undefined,
  ...keys: string[]
): string | undefined => {
  if (!variables?.length) return undefined;
  const normalized = new Map(variables.map(v => [v.name.toLowerCase(), v.value]));
  for (const key of keys) {
    const val = trimOrUndefined(normalized.get(key.toLowerCase()));
    if (val) return val;
  }
  return undefined;
};

const resolveNativeCardConfigMediaUrlFromCard = (
  card: NonNullable<HierarchicalMediaPlanCreative['nativeCards']>[number],
  creative: HierarchicalMediaPlanCreative,
): string | undefined => {
  const variables =
    card?.nativeCardConfig?.variables
      ?.map(v => ({
        name: trimOrUndefined(v?.name) ?? '',
        value: trimOrUndefined(v?.value),
      }))
      .filter(v => v.name) ?? [];
  const videoUrl = readNativeCardConfigVariable(variables, 'video_url', 'videoUrl');
  const imageUrl = readNativeCardConfigVariable(variables, 'image_url', 'imageUrl', 'creative_url');
  const preferVideo = isHierarchicalMediaPlanNativeVideoCreative(creative);
  const chosen = preferVideo ? videoUrl ?? imageUrl : imageUrl ?? videoUrl;
  if (!chosen || !isUrl(chosen)) return undefined;
  return isLikelyMediaAssetUrl(chosen) ? chosen : undefined;
};

/** First image/video URL from native card `nativeCardConfig.variables` (e.g. `video_url` for NATIVE_VIDEO). */
export const resolveNativeCardsMediaPreviewUrl = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  for (const card of creative?.nativeCards ?? []) {
    const url = resolveNativeCardConfigMediaUrlFromCard(card, creative);
    if (url) return url;
  }
  return undefined;
};

const readDspCarouselItemAtIndex = (
  creative: HierarchicalMediaPlanCreative,
  index: number,
): Record<string, unknown> | null => {
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  for (const translation of dsp) {
    if (!Array.isArray(translation.value)) continue;
    const item = translation.value[index];
    if (isDspCarouselItem(item) && hasDspCarouselItemShape(item)) {
      return item;
    }
  }
  return null;
};

const mapNativeCardToView = (
  card: NonNullable<HierarchicalMediaPlanCreative['nativeCards']>[number],
  cardIndex: number,
  creative: HierarchicalMediaPlanCreative,
): NativeMediaPlanCardView => {
  const templateType = String(card?.nativeCardConfig?.templateType ?? 'GENERAL').toUpperCase();
  const ctaFallback = resolveCreativeLevelCallToAction(creative);
  const urlFallback = resolveCreativeLevelDestinationUrl(creative);
  const dspItem = readDspCarouselItemAtIndex(creative, cardIndex);
  const variables =
    card?.nativeCardConfig?.variables
      ?.map(v => ({
        name: trimOrUndefined(v?.name) ?? '',
        value: trimOrUndefined(v?.value),
      }))
      .filter(v => v.name) ?? undefined;

  const headline =
    trimOrUndefined(card?.headline) ??
    readNativeCardConfigVariable(variables, 'heading', 'headline') ??
    trimOrUndefined(dspItem?.creative_item_heading) ??
    trimOrUndefined(creative?.headline);
  const description =
    trimOrUndefined(card?.description) ??
    readNativeCardConfigVariable(variables, 'description', 'primary_text', 'primaryText') ??
    trimOrUndefined(dspItem?.creative_item_description);
  const mediaFromConfig = resolveNativeCardConfigMediaUrlFromCard(card, creative);
  const assetUrl =
    trimOrUndefined(card?.assetUrl) ??
    mediaFromConfig ??
    (() => {
      const fromDsp = trimOrUndefined(dspItem?.creative_item_creativeUrl);
      return fromDsp && isUrl(fromDsp) && isLikelyMediaAssetUrl(fromDsp) ? fromDsp : undefined;
    })();
  const destinationUrl =
    readMetadataField(card?.metadata, 'destinationUrl') ??
    readNativeCardConfigVariable(variables, 'destination_url', 'destinationUrl') ??
    trimOrUndefined(dspItem?.creative_item_destinationUrl) ??
    urlFallback;
  const callToAction =
    readMetadataField(card?.metadata, 'callToAction') ??
    readNativeCardConfigVariable(variables, 'cta', 'call_to_action', 'callToAction') ??
    ctaFallback;

  return {
    cardIndex,
    label: isLeadTemplateType(templateType) ? 'Lead Form' : `Card ${cardIndex + 1}`,
    templateType,
    headline,
    description,
    assetUrl,
    destinationUrl,
    callToAction,
    variables,
  };
};

const extractGeneralCardsFromDspCarouselItems = (
  creative: HierarchicalMediaPlanCreative,
): NativeMediaPlanCardView[] => {
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  const ctaFallback = resolveCreativeLevelCallToAction(creative);
  const urlFallback = resolveCreativeLevelDestinationUrl(creative);
  const cards: NativeMediaPlanCardView[] = [];

  dsp.forEach(translation => {
    const { value } = translation;
    if (!Array.isArray(value)) return;
    value.forEach((item, idx) => {
      if (!isDspCarouselItem(item) || !hasDspCarouselItemShape(item)) return;
      const headline = trimOrUndefined(item.creative_item_heading);
      const description = trimOrUndefined(item.creative_item_description);
      const assetUrl = trimOrUndefined(item.creative_item_creativeUrl);
      const destinationUrl = trimOrUndefined(item.creative_item_destinationUrl) ?? urlFallback;
      if (!headline && !description && !assetUrl && !destinationUrl) return;
      cards.push({
        cardIndex: idx,
        label: `Card ${cards.length + 1}`,
        templateType: 'GENERAL',
        headline,
        description,
        assetUrl: assetUrl && isUrl(assetUrl) ? assetUrl : undefined,
        destinationUrl,
        callToAction: ctaFallback,
      });
    });
  });

  return cards;
};

const extractGeneralCardsFromMediaUrlArrays = (creative: HierarchicalMediaPlanCreative): NativeMediaPlanCardView[] => {
  const dsp = (creative?.dspTranslations || []) as DspTranslation[];
  const ctaFallback = resolveCreativeLevelCallToAction(creative);
  const urlFallback = resolveCreativeLevelDestinationUrl(creative);
  const headlineFallback = trimOrUndefined(creative?.headline);
  const descFallback = trimOrUndefined(creative?.description);
  const adText = trimOrUndefined(dsp.find(t => t.key === 'adText')?.value);

  const urlLists: string[][] = [];
  for (const key of ['imageIds', 'storyMediaUrls']) {
    const entry = dsp.find(t => t.key === key);
    if (Array.isArray(entry?.value)) {
      const urls = entry.value.filter((u): u is string => typeof u === 'string' && isUrl(u));
      if (urls.length) urlLists.push(urls);
    }
  }

  const urls = urlLists[0] ?? [];
  if (!urls.length) return [];

  return urls.map((assetUrl, idx) => ({
    cardIndex: idx,
    label: `Card ${idx + 1}`,
    templateType: 'GENERAL',
    headline: headlineFallback,
    description: adText ?? descFallback,
    assetUrl,
    destinationUrl: urlFallback,
    callToAction: ctaFallback,
  }));
};

/** Splits native cards into LEAD vs GENERAL buckets for the publish detail panel. */
export const extractNativeMediaPlanCards = (creative: HierarchicalMediaPlanCreative): NativeMediaPlanCardsResult => {
  let leadCard: NativeMediaPlanCardView | null = null;
  const generalCards: NativeMediaPlanCardView[] = [];

  const rawNativeCards = (creative?.nativeCards ?? []).filter(Boolean);
  const hasPopulatedNativeCards = rawNativeCards.some(nativeCardHasUsableData);

  if (hasPopulatedNativeCards) {
    let generalIndex = 0;
    rawNativeCards.forEach((card, idx) => {
      if (!nativeCardHasUsableData(card)) return;
      const view = mapNativeCardToView(card, idx, creative);
      if (isLeadTemplateType(view.templateType)) {
        leadCard = view;
        return;
      }
      generalCards.push({ ...view, label: `Card ${generalIndex + 1}`, cardIndex: generalIndex });
      generalIndex += 1;
    });
  } else {
    generalCards.push(...extractGeneralCardsFromDspCarouselItems(creative));
    if (!generalCards.length) {
      generalCards.push(...extractGeneralCardsFromMediaUrlArrays(creative));
    }
  }

  return { leadCard, generalCards };
};

const formatNativeLeadFieldValue = (raw: unknown): React.ReactNode => {
  if (raw === null || raw === undefined || raw === '') return '—';
  if (typeof raw === 'string' && isUrl(raw)) return formatUrlValue(raw);
  if (typeof raw === 'boolean') return raw ? 'Yes' : 'No';
  return formatMediaPlanDisplayValue(raw);
};

/** Grid rows for the Lead Form tab from LEAD card `nativeCardConfig.variables`. */
export const getNativeLeadFormFields = (
  leadCard: NativeMediaPlanCardView,
): Array<{ label: string; value: React.ReactNode }> => {
  const vars = leadCard.variables ?? [];
  if (!vars.length) return [];

  return vars.map(v => ({
    label: `${camelCaseToReadable(v.name)}:`,
    value: formatNativeLeadFieldValue(v.value),
  }));
};

/** Short placement label for "Cards — Feed" section header. */
const shortNativeCardsPlacementLabel = (full: string): string => {
  const t = full.trim();
  if (!t) return t;
  const l = t.toLowerCase();
  if (l.includes('reel')) return 'Reels';
  if (l.includes('story') || l.includes('stories')) return 'Story';
  if (l.includes('feed') && !l.includes('carousel')) return 'Feed';
  return (
    t
      .replace(/^facebook\s+/i, '')
      .replace(/^meta\s+/i, '')
      .replace(/^instagram\s+/i, '')
      .replace(/\s+video$/i, '')
      .trim() || t
  );
};

/** Placement preview for native cards section — prefers inventory/placementId names over generic "Image N". */
export function resolveNativePlacementPreviewSlide(
  creative: HierarchicalMediaPlanCreative,
  adItem?: HierarchicalMediaPlanAdItem | null,
): PlacementSlideMeta {
  const placementNamesById = buildPlacementNamesByIdForPublish(creative, adItem);
  const previewUrl = resolveCreativePreviewAssetUrl(creative);

  const fromAssetRows = slidesFromPlacementAssetRows(creative, placementNamesById);
  if (fromAssetRows?.length) {
    const slide = fromAssetRows[0];
    if (previewUrl && !slide.imageUrl) {
      return { ...slide, imageUrl: previewUrl };
    }
    return slide;
  }

  const inventoryPlacements = adItem?.targetingMetadata?.inventory?.placements ?? [];
  if (inventoryPlacements.length) {
    const p = inventoryPlacements[0];
    const groupId = p?.groupId != null ? String(p.groupId).trim() : '';
    const title =
      (typeof p?.name === 'string' && p.name.trim()) || (groupId && placementNamesById.get(groupId)) || 'Placement';
    return { title, subtitle: '—', imageUrl: previewUrl };
  }

  return { title: 'Placement', subtitle: '—', imageUrl: previewUrl };
}

/** Resolves placement subtitle for the native cards carousel section (e.g. "Feed"). */
export const resolveNativeCardsSectionPlacementLabel = (
  creative: HierarchicalMediaPlanCreative,
  adItem?: HierarchicalMediaPlanAdItem | null,
): string => {
  const slide = resolveNativePlacementPreviewSlide(creative, adItem);
  const title = slide.title.trim();
  if (title && title !== 'Placement') {
    return shortNativeCardsPlacementLabel(title);
  }
  return 'Placement';
};
