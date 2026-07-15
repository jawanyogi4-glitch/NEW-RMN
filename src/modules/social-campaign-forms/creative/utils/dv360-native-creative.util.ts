import {
  isMainAssetImageVariable,
  isMainAssetVideoVariable,
  readImageDimensionsFromUrl,
} from '@/modules/creatives/submodules/template/helper/native-template-validation.helper';
import type { UnifiedDisplayChannelGroup } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import type {
  NativeCardConfigFormCard,
  NativeCardConfigFormState,
  NativeCardConfigFormVariable,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { deriveCreativeSizeFromAssetUrl } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import type { OffsiteTemplateChannelPlacement } from '@/modules/social-campaign-forms/creative/utils/native-cards-template.util';
import MediaService from '@/services/media/media.service';

export const CREATIVE_DIMENSION_PLACEHOLDER = 'creative_dimension';

function normalizePlaceholder(value: string | null | undefined): string {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

export function isCreativeDimensionPlaceholder(placeholder: string | null | undefined): boolean {
  return normalizePlaceholder(placeholder) === CREATIVE_DIMENSION_PLACEHOLDER;
}

/** Normalizes DSP codes/names for comparisons (e.g. `DV360`, `dv360`). */
export function normalizedDspChannelToken(channelCode: string | undefined | null): string {
  return String(channelCode ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function isDv360DspChannel(channelCode: string | undefined | null): boolean {
  return normalizedDspChannelToken(channelCode) === 'dv360';
}

/** e.g. `dv360_native_oa_desktopweb_…` */
export function isDv360PlacementId(placementId: string | null | undefined): boolean {
  const id = String(placementId ?? '').trim().toLowerCase();
  return id.startsWith('dv360_') || id.includes('_dv360_');
}

export function targetsDv360(args: {
  adItemChannelCodes?: ReadonlyArray<string | null | undefined>;
  templateChannelConfig?: ReadonlyArray<OffsiteTemplateChannelPlacement>;
  channelGroupCodes?: ReadonlyArray<string | null | undefined>;
  placementIds?: ReadonlyArray<string | null | undefined>;
}): boolean {
  const {
    adItemChannelCodes = [],
    templateChannelConfig = [],
    channelGroupCodes = [],
    placementIds = [],
  } = args;
  if (adItemChannelCodes.some(c => isDv360DspChannel(c))) return true;
  if (channelGroupCodes.some(c => isDv360DspChannel(c))) return true;
  if (placementIds.some(id => isDv360PlacementId(id))) return true;
  return templateChannelConfig.some(
    row => isDv360DspChannel(row.channelName) || isDv360DspChannel(row.dspChannelName),
  );
}

export function formatCreativeDimensionValue(width: number, height: number): string {
  return `${Math.round(width)}x${Math.round(height)}`;
}

export function cardHasCreativeDimensionVariable(variables: ReadonlyArray<NativeCardConfigFormVariable>): boolean {
  return variables.some(v => isCreativeDimensionPlaceholder(v.name));
}

/** Prefer video main asset when both are set; otherwise image. */
export function findMainAssetInCardVariables(
  variables: ReadonlyArray<NativeCardConfigFormVariable>,
): { url: string; kind: 'image' | 'video' } | null {
  const byName = new Map(variables.map(v => [normalizePlaceholder(v.name), v]));
  const videoVar = byName.get('video_url');
  const imageVar = byName.get('image_url');

  const videoUrl = typeof videoVar?.value === 'string' ? videoVar.value.trim() : '';
  if (videoUrl && isMainAssetVideoVariable({ placeholder: videoVar?.name ?? 'video_url' })) {
    return { url: videoUrl, kind: 'video' };
  }

  const imageUrl = typeof imageVar?.value === 'string' ? imageVar.value.trim() : '';
  if (imageUrl && isMainAssetImageVariable({ placeholder: imageVar?.name ?? 'image_url' })) {
    return { url: imageUrl, kind: 'image' };
  }

  return null;
}

function resolveCreativeDimensionFromAssetUrl(url: string, _kind: 'image' | 'video'): string | null {
  const fromFilename = deriveCreativeSizeFromAssetUrl(url);
  if (fromFilename) return fromFilename;
  return null;
}

export async function resolveCreativeDimensionFromCardVariables(
  variables: ReadonlyArray<NativeCardConfigFormVariable>,
): Promise<string | null> {
  const main = findMainAssetInCardVariables(variables);
  if (!main?.url) return null;

  const fromUrl = resolveCreativeDimensionFromAssetUrl(main.url, main.kind);
  const mediaService = new MediaService();
  if (main.kind === 'video') {
    const meta = await mediaService.getVideoMetadataFromUrl(main.url);
    if (meta?.width && meta?.height && meta.width > 0 && meta.height > 0) {
      return formatCreativeDimensionValue(meta.width, meta.height);
    }
    return fromUrl;
  }

  const dims = await readImageDimensionsFromUrl(main.url);
  if (dims?.width && dims?.height) {
    return formatCreativeDimensionValue(dims.width, dims.height);
  }
  return fromUrl;
}

export function applyCreativeDimensionToCardVariables(
  variables: NativeCardConfigFormVariable[],
  dimensionValue: string,
): NativeCardConfigFormVariable[] {
  if (cardHasCreativeDimensionVariable(variables)) {
    return variables.map(v =>
      isCreativeDimensionPlaceholder(v.name) ? { ...v, value: dimensionValue } : v,
    );
  }
  if (!dimensionValue.trim()) return variables;
  return [
    ...variables,
    {
      name: CREATIVE_DIMENSION_PLACEHOLDER,
      displayName: 'Creative Dimension',
      value: dimensionValue,
      type: null,
      isRequired: false,
    },
  ];
}

/** Ensures every card includes `creative_dimension` before the GraphQL mutation (sync submit path). */
export async function enrichNativeCardsConfigForDv360Submit(args: {
  state: NativeCardConfigFormState | undefined;
  adItemChannelCodes?: ReadonlyArray<string | null | undefined>;
  placementIds?: ReadonlyArray<string | null | undefined>;
}): Promise<NativeCardConfigFormState | undefined> {
  const { state, adItemChannelCodes = [], placementIds = [] } = args;
  if (!state?.cardsByKey) return state;

  const isDv360 = targetsDv360({ adItemChannelCodes, placementIds });
  if (!isDv360) return state;

  let changed = false;
  const nextCards: Record<string, NativeCardConfigFormCard> = { ...state.cardsByKey };

  for (const [tabKey, card] of Object.entries(nextCards)) {
    if (!card?.variables?.length) continue;
    const dimensionValue = (await resolveCreativeDimensionFromCardVariables(card.variables)) ?? '';
    const variables = applyCreativeDimensionToCardVariables(card.variables, dimensionValue);
    if (JSON.stringify(variables) !== JSON.stringify(card.variables)) {
      nextCards[tabKey] = { ...card, variables };
      changed = true;
    }
  }

  return changed ? { ...state, cardsByKey: nextCards } : state;
}

/** Variables shown in the cards form — hides `creative_dimension` for DV360 (auto-filled on save). */
export function filterCardVariablesForDv360Display<
  T extends { placeholder: string },
>(variables: ReadonlyArray<T>, isDv360: boolean): T[] {
  if (!isDv360) return [...variables];
  return variables.filter(v => !isCreativeDimensionPlaceholder(v.placeholder));
}

export function getDv360ChannelCodesFromGroups(
  channelGroups: ReadonlyArray<UnifiedDisplayChannelGroup>,
): string[] {
  return channelGroups.map(g => g.channelCode).filter((c): c is string => Boolean(c && String(c).trim()));
}
