import { OffsiteTemplateCardVariableType, OffsiteTemplateCardVariableTypeConstraintDefinitions } from 'types';
import type { TemplateAdMediaKind } from './offsite-template-placement.helper';

type ConstraintDefinition = OffsiteTemplateCardVariableTypeConstraintDefinitions['allowedConstraints'][number];

export type ConstraintValues = Record<string, number | string>;

export type OffsiteTemplateConstraintEntry = { key: string; value: string | number };

export const MAIN_ASSET_IMAGE_PLACEHOLDER = 'image_url';
export const MAIN_ASSET_VIDEO_PLACEHOLDER = 'video_url';

type MainAssetVariableRef = {
  id: string;
  placeholder?: string | null;
  variable?: string | null;
  category?: string | null;
};

function normalizePlaceholder(value: string | null | undefined): string {
  return String(value ?? '').trim().toLowerCase();
}

export function isMainAssetImageVariable(v: { placeholder?: string | null; variable?: string | null }): boolean {
  const ph = normalizePlaceholder(v.placeholder);
  const variable = normalizePlaceholder(v.variable);
  return ph === MAIN_ASSET_IMAGE_PLACEHOLDER || variable === MAIN_ASSET_IMAGE_PLACEHOLDER;
}

export function isMainAssetVideoVariable(v: { placeholder?: string | null; variable?: string | null }): boolean {
  const ph = normalizePlaceholder(v.placeholder);
  const variable = normalizePlaceholder(v.variable);
  return ph === MAIN_ASSET_VIDEO_PLACEHOLDER || variable === MAIN_ASSET_VIDEO_PLACEHOLDER;
}

export function findMainAssetVariableId(
  catalog: ReadonlyArray<MainAssetVariableRef>,
  kind: TemplateAdMediaKind,
): string | undefined {
  const matcher = kind === 'display' ? isMainAssetImageVariable : isMainAssetVideoVariable;
  return catalog.find(v => !isLeadIabCategory(v.category) && matcher(v))?.id;
}

/** UI state for main-asset rows when an ad type (Display / Video) is selected. */
export type MainAssetVariableUiState = 'locked' | 'disabled';

export function getMainAssetVariableUiState(
  v: { placeholder?: string | null; variable?: string | null },
  kind: TemplateAdMediaKind | null | undefined,
): MainAssetVariableUiState | null {
  if (!kind) return null;
  if (isMainAssetImageVariable(v)) return kind === 'display' ? 'locked' : 'disabled';
  if (isMainAssetVideoVariable(v)) return kind === 'video' ? 'locked' : 'disabled';
  return null;
}

export function generalTabsHaveMainAssetSelected(args: {
  selectedByTab: Record<string, string[]>;
  generalTabKeys: readonly string[];
  catalog: ReadonlyArray<MainAssetVariableRef>;
}): boolean {
  const { selectedByTab, generalTabKeys, catalog } = args;
  const imageId = findMainAssetVariableId(catalog, 'display');
  const videoId = findMainAssetVariableId(catalog, 'video');
  return generalTabKeys.some(k => {
    const ids = selectedByTab[k] ?? [];
    return (imageId != null && ids.includes(imageId)) || (videoId != null && ids.includes(videoId));
  });
}

/**
 * On ad type change: select the matching main asset (image_url / video_url) on every general tab
 * and remove the other main asset when present.
 */
export function applyMainAssetSelectionForMediaKind(args: {
  selectedByTab: Record<string, string[]>;
  generalTabKeys: readonly string[];
  catalog: ReadonlyArray<MainAssetVariableRef>;
  kind: TemplateAdMediaKind;
}): Record<string, string[]> {
  const { selectedByTab, generalTabKeys, catalog, kind } = args;
  const selectId = findMainAssetVariableId(catalog, kind);
  const otherKind: TemplateAdMediaKind = kind === 'display' ? 'video' : 'display';
  const removeId = findMainAssetVariableId(catalog, otherKind);

  const next: Record<string, string[]> = { ...selectedByTab };
  for (const tabKey of generalTabKeys) {
    let curr = [...(next[tabKey] ?? [])];
    if (removeId) curr = curr.filter(id => id !== removeId);
    if (selectId && !curr.includes(selectId)) curr.push(selectId);
    next[tabKey] = Array.from(new Set(curr));
  }
  return next;
}

export function validateMainAssetSelectionForMediaKind(args: {
  selectedByTab: Record<string, string[]>;
  generalTabKeys: readonly string[];
  catalog: ReadonlyArray<MainAssetVariableRef>;
  kind?: TemplateAdMediaKind | null;
}): string | null {
  const { selectedByTab, generalTabKeys, catalog, kind } = args;
  const imageId = findMainAssetVariableId(catalog, 'display');
  const videoId = findMainAssetVariableId(catalog, 'video');

  for (const tabKey of generalTabKeys) {
    const ids = selectedByTab[tabKey] ?? [];
    const hasImage = Boolean(imageId && ids.includes(imageId));
    const hasVideo = Boolean(videoId && ids.includes(videoId));

    if (kind === 'display') {
      if (!hasImage) return 'Each card must include the Image main asset for Display ad type';
      continue;
    }
    if (kind === 'video') {
      if (!hasVideo) return 'Each card must include the Video main asset for Video ad type';
      continue;
    }

    if (!hasImage && !hasVideo) {
      return 'Each card must include at least one main asset — Image or Video';
    }
  }

  return null;
}

export function isLeadIabCategory(category: string | null | undefined): boolean {
  return (
    String(category ?? '')
      .trim()
      .toUpperCase() === 'LEAD'
  );
}

/** Whether a variable belongs on the Lead tab vs general (Featured / card) tabs. */
export function variableBelongsOnNativeTab(tabKey: string, category: string | null | undefined): boolean {
  return tabKey === 'lead' ? isLeadIabCategory(category) : !isLeadIabCategory(category);
}

type NativeTabHydrationVariableRef = {
  id: string;
  placeholder?: string | null;
  variable?: string | null;
  category?: string | null;
  isRequired?: boolean | null;
};

/**
 * Resolves a template card variable placeholder to the correct IAB catalog row for a tab.
 * Placeholders such as `headline` and `description` exist in both LEAD and GENERAL catalogs;
 * a single global map would keep the last category and break lead-tab hydration on edit.
 */
export function resolveIabVariableForNativeTab(
  tabKey: string,
  placeholder: string,
  iabVariables: ReadonlyArray<NativeTabHydrationVariableRef>,
): NativeTabHydrationVariableRef | undefined {
  const key = String(placeholder ?? '').trim();
  if (!key) return undefined;

  const matches = iabVariables.filter(row => {
    const ph = String(row.placeholder ?? '').trim();
    const variable = String(row.variable ?? '').trim();
    return ph === key || variable === key;
  });
  if (!matches.length) return undefined;

  const wantsLead = tabKey === 'lead';
  const categoryMatch = matches.find(row =>
    wantsLead ? isLeadIabCategory(row.category) : !isLeadIabCategory(row.category),
  );
  return categoryMatch ?? matches[0];
}

export function getSelectedIdsForNativeTab(tabKey: string, selectedByTab: Record<string, string[]>): string[] {
  if (tabKey === 'lead') return selectedByTab.lead ?? [];
  if (tabKey === 'featured') return selectedByTab.featured ?? [];
  return selectedByTab[tabKey] ?? [];
}

/** Case-insensitive normalization to the `OffsiteTemplateCardVariableType` enum value. */
export function normalizeVariableType(value: string | null | undefined): OffsiteTemplateCardVariableType | undefined {
  if (value == null) return undefined;
  const upper = String(value).toUpperCase();
  return (Object.values(OffsiteTemplateCardVariableType) as string[]).includes(upper)
    ? (upper as OffsiteTemplateCardVariableType)
    : undefined;
}

/**
 * Maps a variable's `assetType` to the constraint definition whose `variableType` matches.
 * The constraint order is preserved as returned by the `getOffsiteVariableConstraints` API.
 */
export function getAllowedConstraintsForVariable(
  assetType: string | null | undefined,
  definitions: OffsiteTemplateCardVariableTypeConstraintDefinitions[] | undefined,
): ConstraintDefinition[] {
  const typeKey = normalizeVariableType(assetType);
  if (!typeKey || !definitions?.length) return [];
  const match = definitions.find(d => normalizeVariableType(d.variableType) === typeKey);
  return match?.allowedConstraints ?? [];
}

export function isConstraintValueFilled(value: number | string | null | undefined): boolean {
  return value != null && value !== '';
}

/** Alternate storage keys for the same logical constraint (authoring vs API definition keys). */
const CONSTRAINT_DEFINITION_KEY_ALIASES: Record<string, readonly string[]> = {
  maxLength: ['maxLength'],
  maxFileSize: ['maxFileSize', 'maxFileSizeInMb'],
  maxFileSizeInMb: ['maxFileSizeInMb', 'maxFileSize'],
  imageWidth: ['imageWidth', 'width'],
  imageHeight: ['imageHeight', 'height'],
  width: ['width', 'imageWidth'],
  height: ['height', 'imageHeight'],
  duration: ['duration', 'durationSeconds'],
  durationSeconds: ['durationSeconds', 'duration'],
};

/**
 * Reads a constraint from authoring `cv` using a definition `key` from `getOffsiteVariableConstraints`,
 * including aliases (e.g. definition `width` ↔ stored `imageWidth` after API hydration).
 */
export function resolveConstraintValueForInput(
  cv: ConstraintValues | undefined,
  definitionKey: string,
): number | string | undefined {
  if (!cv) return undefined;
  const keys = CONSTRAINT_DEFINITION_KEY_ALIASES[definitionKey] ?? [definitionKey];
  for (const k of keys) {
    const val = cv[k];
    if (isConstraintValueFilled(val)) return val;
  }
  return undefined;
}

/**
 * Maps authoring state (`nativeConstraintValues`) to the offsite template API `constraints` array.
 * UI keys follow `getOffsiteVariableConstraints` where possible; API expects e.g. `maxFileSizeInMb`, `width`, `height`.
 */
export function buildOffsiteTemplateVariableConstraintsForApi(
  cv: ConstraintValues | undefined | null,
): OffsiteTemplateConstraintEntry[] {
  if (!cv) return [];

  /** UI / definition key → payload `key` (Meta-style contract). */
  const uiToApiKey: Record<string, string> = {
    maxLength: 'maxLength',
    maxFileSize: 'maxFileSizeInMb',
    maxFileSizeInMb: 'maxFileSizeInMb',
    imageWidth: 'width',
    imageHeight: 'height',
    width: 'width',
    height: 'height',
    duration: 'durationSeconds',
    durationSeconds: 'durationSeconds',
  };

  const order = [
    'maxLength',
    'maxFileSize',
    'maxFileSizeInMb',
    'imageWidth',
    'imageHeight',
    'width',
    'height',
    'duration',
    'durationSeconds',
  ];

  const coerce = (apiKey: string, raw: number | string): string | number => {
    if (apiKey === 'maxLength') return String(raw).trim();
    const n = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(/,/g, '.'));
    return Number.isFinite(n) ? n : String(raw);
  };

  const byApiKey = new Map<string, string | number>();

  const ingest = (uiKey: string) => {
    if (!(uiKey in cv)) return;
    const raw = cv[uiKey];
    if (!isConstraintValueFilled(raw)) return;
    const apiKey = uiToApiKey[uiKey] ?? uiKey;
    byApiKey.set(apiKey, coerce(apiKey, raw));
  };

  for (const k of order) {
    ingest(k);
  }
  for (const [k, raw] of Object.entries(cv)) {
    if (order.includes(k)) continue;
    if (!isConstraintValueFilled(raw)) continue;
    const apiKey = uiToApiKey[k] ?? k;
    byApiKey.set(apiKey, coerce(apiKey, raw));
  }

  return Array.from(byApiKey.entries()).map(([key, value]) => ({ key, value }));
}

/**
 * Maps API `constraints[].{ key, value }` (e.g. Meta template contract) into authoring `ConstraintValues`
 * (`maxFileSize`, `imageWidth`, …) used by the native template form.
 */
export function ingestApiConstraintsToConstraintValues(constraints: unknown): ConstraintValues {
  if (!Array.isArray(constraints)) return {};
  const API_TO_UI: Record<string, string> = {
    maxLength: 'maxLength',
    maxFileSizeInMb: 'maxFileSize',
    maxFileSize: 'maxFileSize',
    width: 'imageWidth',
    height: 'imageHeight',
    imageWidth: 'imageWidth',
    imageHeight: 'imageHeight',
    duration: 'durationSeconds',
    durationSeconds: 'durationSeconds',
  };
  const out: ConstraintValues = {};
  for (const item of constraints) {
    if (item == null || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const apiKey = rec.key != null ? String(rec.key) : '';
    if (!apiKey) continue;
    const uiKey = API_TO_UI[apiKey] ?? apiKey;
    const val = rec.value;
    if (val == null || val === '') continue;
    out[uiKey] = typeof val === 'number' ? val : String(val);
  }
  return out;
}

export type OffsiteTemplateCardVariablePayload = {
  name: string;
  type: string | null;
  placeholder: string;
  isRequired: boolean;
  leadFieldCategory?: string;
  constraints?: OffsiteTemplateConstraintEntry[];
  question?: string;
  mcqOptions?: string[];
  isMultiSelect?: boolean;
  isEditable?: boolean;
};

/** Builds a single card variable entry for offsite template create/update API payloads. */
export function buildOffsiteTemplateCardVariablePayload(
  v: {
    name: string;
    placeholder: string;
    assetType?: string | null;
    leadFieldCategory?: string | null;
    question?: string | null;
    mcqOptions?: string[] | null;
    isMultiSelect?: boolean | null;
    isEditable?: boolean | null;
  },
  options: {
    isRequired: boolean;
    constraintValues?: ConstraintValues;
  },
): OffsiteTemplateCardVariablePayload {
  const type = normalizeVariableType(v.assetType) ?? v.assetType ?? null;
  const leadFieldCategory =
    typeof v.leadFieldCategory === 'string' && v.leadFieldCategory.trim() !== ''
      ? v.leadFieldCategory.trim()
      : undefined;
  const base = {
    name: v.name,
    type,
    placeholder: v.placeholder,
    isRequired: options.isRequired,
    ...(leadFieldCategory ? { leadFieldCategory } : {}),
  };

  if (type === OffsiteTemplateCardVariableType.Mcq) {
    return {
      ...base,
      question: v.question?.trim() || v.name,
      mcqOptions: v.mcqOptions ?? [],
      isMultiSelect: v.isMultiSelect ?? false,
      ...(typeof v.isEditable === 'boolean' ? { isEditable: v.isEditable } : {}),
    };
  }

  const constraints = buildOffsiteTemplateVariableConstraintsForApi(options.constraintValues);
  return constraints.length > 0 ? { ...base, constraints } : base;
}

export type ParsedImageConstraints = {
  maxFileSizeMb?: number;
  width?: number;
  height?: number;
};

function parseNumericConstraint(raw: number | string | undefined | null): number | undefined {
  if (raw == null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(/,/g, '.'));
  return Number.isFinite(n) ? n : undefined;
}

/** Reads image constraint values from template variable `constraintValues`. */
export function parseImageConstraints(cv: ConstraintValues | undefined | null): ParsedImageConstraints {
  if (!cv) return {};
  const maxFileSizeMb = parseNumericConstraint(
    resolveConstraintValueForInput(cv, 'maxFileSizeInMb') ?? resolveConstraintValueForInput(cv, 'maxFileSize'),
  );
  const width = parseNumericConstraint(
    resolveConstraintValueForInput(cv, 'width') ?? resolveConstraintValueForInput(cv, 'imageWidth'),
  );
  const height = parseNumericConstraint(
    resolveConstraintValueForInput(cv, 'height') ?? resolveConstraintValueForInput(cv, 'imageHeight'),
  );
  return {
    maxFileSizeMb,
    width: width != null ? Math.floor(width) : undefined,
    height: height != null ? Math.floor(height) : undefined,
  };
}

/** Upload hint for image fields (e.g. "Max 2 MB, 1080×1080 px"). */
export function buildImageConstraintUploadHint(cv: ConstraintValues | undefined | null): string {
  const spec = parseImageConstraints(cv);
  const parts: string[] = [];
  if (spec.maxFileSizeMb != null) parts.push(`Max ${spec.maxFileSizeMb} MB`);
  if (spec.width != null && spec.height != null) parts.push(`${spec.width}×${spec.height} px`);
  return parts.length > 0 ? parts.join(', ') : 'Supports JPEG or PNG formats';
}

export function hasImageConstraints(cv: ConstraintValues | undefined | null): boolean {
  const spec = parseImageConstraints(cv);
  return spec.maxFileSizeMb != null || (spec.width != null && spec.height != null);
}

/** Validates file size against template max file size constraint. */
export function validateImageFileSizeAgainstConstraints(
  fileSizeBytes: number,
  cv: ConstraintValues | undefined | null,
  label: string,
): string | null {
  const spec = parseImageConstraints(cv);
  if (spec.maxFileSizeMb == null) return null;
  const maxBytes = spec.maxFileSizeMb * 1024 * 1024;
  if (fileSizeBytes > maxBytes) {
    return `${label} must be at most ${spec.maxFileSizeMb} MB`;
  }
  return null;
}

/** Validates image dimensions against template width/height constraints. */
export function validateImageDimensionsAgainstConstraints(
  width: number,
  height: number,
  cv: ConstraintValues | undefined | null,
  label: string,
): string | null {
  const spec = parseImageConstraints(cv);
  if (spec.width == null || spec.height == null) return null;
  if (width !== spec.width || height !== spec.height) {
    return `${label} must be ${spec.width}×${spec.height} px (uploaded image is ${width}×${height} px)`;
  }
  return null;
}

/** Loads image dimensions from a remote URL (browser Image API). */
export async function readImageDimensionsFromUrl(
  url: string,
): Promise<{ width: number; height: number } | null> {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed) return null;
  try {
    const dims = await new Promise<{ width: number; height: number } | null>(resolve => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        resolve(w > 0 && h > 0 ? { width: w, height: h } : null);
      };
      img.onerror = () => resolve(null);
      img.src = trimmed;
    });
    return dims;
  } catch {
    return null;
  }
}

/** Validates an uploaded image URL against template image constraints (dimensions). */
export async function validateImageUrlAgainstConstraints(
  url: string,
  cv: ConstraintValues | undefined | null,
  label: string,
): Promise<string | null> {
  if (!hasImageConstraints(cv)) return null;
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed) return null;

  const spec = parseImageConstraints(cv);
  if (spec.width != null && spec.height != null) {
    const dims = await readImageDimensionsFromUrl(trimmed);
    if (!dims) {
      return `Unable to verify dimensions for ${label}. Please re-upload the image.`;
    }
    const dimErr = validateImageDimensionsAgainstConstraints(dims.width, dims.height, cv, label);
    if (dimErr) return dimErr;
  }

  return null;
}
