/**
 * Placement row qualifies for nativeCards when template is set and image is on the row
 * or only inside templateVariables (e.g. img_main).
 * Kept in a tiny module to avoid circular imports with creative-form.provider.
 */
export function nativePayloadPlacementRowQualifies(asset: unknown): boolean {
  const a = asset as {
    templateId?: string;
    assetUrl?: string | null;
    templateVariables?: unknown;
  };
  const tid = String(a?.templateId ?? '').trim();
  if (!tid) return false;
  const assetUrl = typeof a?.assetUrl === 'string' ? a.assetUrl.trim() : '';
  if (assetUrl) return true;
  const tv = a?.templateVariables;
  if (!tv || typeof tv !== 'object' || Array.isArray(tv)) return false;
  for (const val of Object.values(tv as Record<string, unknown>)) {
    if (typeof val === 'string' && val.trim().startsWith('http')) return true;
    if (Array.isArray(val) && val.length > 0) {
      const first = val[0];
      if (typeof first === 'string' && first.trim().startsWith('http')) return true;
    }
  }
  return false;
}
