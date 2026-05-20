import type { UnifiedAdItem } from 'types';
import type { UnifiedDisplayChannelGroup } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';

export type NativeOffsiteTemplateVariableRow = {
  name: string;
  variable: string;
  category: string;
  assetType: number | null;
};

function mapVariableDescriptors(data: unknown[]): NativeOffsiteTemplateVariableRow[] {
  return data
    .filter((v): v is Record<string, unknown> => v != null && typeof v === 'object')
    .map(v => ({
      name: String(v.name ?? ''),
      variable: String(v.variable ?? v.key ?? v.id ?? ''),
      category: String(v.category ?? v.type ?? '').toLowerCase(),
      assetType: typeof v.assetType === 'number' ? v.assetType : v.assetType != null ? Number(v.assetType) : null,
    }))
    .filter(v => v.variable.length > 0);
}

/**
 * API returns `templateVariables` as JSON — often an array of descriptors; may be a JSON string or wrapped object.
 */
export function parseOffsiteTemplateVariables(raw: unknown): NativeOffsiteTemplateVariableRow[] {
  let data: unknown = raw;
  if (typeof data === 'string') {
    const s = data.trim();
    if (!s) return [];
    try {
      data = JSON.parse(s);
    } catch {
      return [];
    }
  }
  if (!data) return [];
  if (Array.isArray(data)) {
    return mapVariableDescriptors(data);
  }
  if (typeof data === 'object') {
    const o = data as Record<string, unknown>;
    const nested = o.variables ?? o.fields ?? o.items ?? o.templateVariableDefinitions;
    if (Array.isArray(nested)) {
      return mapVariableDescriptors(nested);
    }
  }
  return [];
}

const NATIVE_IMAGE_CATEGORIES = new Set(['img', 'image', 'photo', 'picture', 'icon']);

export function isNativeImageVariable(v: NativeOffsiteTemplateVariableRow): boolean {
  return NATIVE_IMAGE_CATEGORIES.has(v.category);
}

export function isNativeMainImageVariable(v: NativeOffsiteTemplateVariableRow): boolean {
  const key = v.variable.toLowerCase();
  if (key === 'img_main') return true;
  if (isNativeImageVariable(v) && (key.includes('main') || key.includes('primary'))) return true;
  return false;
}

/** Primary image variable for aspect-ratio / placement matching. */
export function getMainImageVariableKey(rows: NativeOffsiteTemplateVariableRow[]): string | null {
  const explicit = rows.find(isNativeMainImageVariable);
  if (explicit) return explicit.variable;
  const mainLike = rows.find(
    r => isNativeImageVariable(r) && /main|primary/i.test(String(r.variable ?? '')),
  );
  if (mainLike) return mainLike.variable;
  const firstImg = rows.find(r => isNativeImageVariable(r));
  return firstImg?.variable ?? null;
}

export function getDspChannelCodesFromAdItem(adItem?: UnifiedAdItem | null): string[] {
  if (!adItem?.adAccounts?.length) return [];
  const codes = adItem.adAccounts.map(a => a?.dspCode).filter((c): c is string => Boolean(c && String(c).trim()));
  return Array.from(new Set(codes.map(c => String(c))));
}

/**
 * Flatten every placement id selected on the ad item (across all channel groups) into a
 * deduped string array — used to scope `getOffsiteTemplates` to templates compatible with
 * the placements actually targeted by this ad item.
 */
export function getPlacementIdsFromChannelGroups(channelGroups?: UnifiedDisplayChannelGroup[] | null): string[] {
  if (!channelGroups?.length) return [];
  const ids = new Set<string>();
  for (const group of channelGroups) {
    for (const placement of group?.placements ?? []) {
      const id = String(placement?.placementId ?? '').trim();
      if (id) ids.add(id);
    }
  }
  return Array.from(ids);
}

export function normalizeTemplateVariableUrl(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && raw.length > 0) {
    const first = raw[0];
    return typeof first === 'string' ? first.trim() : '';
  }
  return '';
}

export function buildTemplateVariablesPayload(
  rows: NativeOffsiteTemplateVariableRow[],
  variables: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const vars = variables || {};
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    const v = vars[r.variable];
    if (v === undefined || v === null) continue;
    if (typeof v === 'string' && !v.trim()) continue;
    out[r.variable] = v;
  }
  return out;
}
