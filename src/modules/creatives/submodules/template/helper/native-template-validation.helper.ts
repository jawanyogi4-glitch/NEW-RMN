import { OffsiteTemplateCardVariableType, OffsiteTemplateCardVariableTypeConstraintDefinitions } from 'types';

type ConstraintDefinition = OffsiteTemplateCardVariableTypeConstraintDefinitions['allowedConstraints'][number];

export type ConstraintValues = Record<string, number | string>;

export type OffsiteTemplateConstraintEntry = { key: string; value: string | number };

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
  duration: ['duration'],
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
    duration: 'duration',
  };

  const order = ['maxLength', 'maxFileSize', 'maxFileSizeInMb', 'imageWidth', 'imageHeight', 'width', 'height', 'duration'];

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
    duration: 'duration',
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
