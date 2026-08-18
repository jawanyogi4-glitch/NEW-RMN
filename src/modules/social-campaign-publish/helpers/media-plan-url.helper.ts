const MEDIA_PLAN_ARRAY_URL_KEYS = ['imageAssetUrl', 'assetUrl', 'mediaUrl', 'videoAssetUrl', 'url'] as const;

const isUrl = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

/** Pulls a displayable media URL from a media-plan array item (string or `{ imageAssetUrl }`-style object). */
export const extractMediaUrlFromPlanArrayItem = (item: unknown): string | undefined => {
  if (typeof item === 'string') {
    const trimmed = item.trim();
    return trimmed && isUrl(trimmed) ? trimmed : undefined;
  }
  if (!item || typeof item !== 'object' || Array.isArray(item)) return undefined;
  const record = item as Record<string, unknown>;
  for (const key of MEDIA_PLAN_ARRAY_URL_KEYS) {
    const raw = record[key];
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed && isUrl(trimmed)) return trimmed;
    }
  }
  return undefined;
};
