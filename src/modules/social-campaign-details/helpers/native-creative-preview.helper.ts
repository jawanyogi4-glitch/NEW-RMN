import React from 'react';
import { LeadFieldCategory, NativeCard, OffsiteVariable, UnifiedCreative } from 'types';
import { LEAD_FIELD_CATEGORY_OPTIONS } from '@/modules/creatives/submodules/template/constants/template-form.constants';
import {
  getLeadQuestionDisplayLabel,
  groupLeadVariablesByFieldCategory,
  isMcqTemplateVariable,
  type OffsiteTemplateCardVariable,
  parseMcqMultiSelectValue,
} from '@/modules/social-campaign-forms/creative/utils/native-cards-template.util';

export type NativePreviewSlide = {
  mediaUrl: string;
  mediaType: 'image' | 'video';
  label: string;
  dimensionsLabel?: string;
};

export type NativeCardDetailView = {
  cardIndex: number;
  label: string;
  headline?: string;
  description?: string;
  destinationUrl?: string;
  callToAction?: string;
  imageUrl?: string;
  dimensionsLabel?: string;
  templateType?: string;
  variables?: Array<{ name: string; value?: string }>;
};

export type LinkedPlacementChip = {
  placementId: string;
  label: string;
  logoUrl?: string;
};

export type NativeCreativeCardsResult = {
  leadCard: NativeCardDetailView | null;
  generalCards: NativeCardDetailView[];
};

export type LeadFormField = {
  label: string;
  value: React.ReactNode;
  subFields?: Array<{ label: string; value: React.ReactNode }>;
};

export type LeadFormSection = {
  title: string;
  fields: LeadFormField[];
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

const isLikelyMediaAssetUrl = (value: string): boolean => {
  if (!isUrl(value)) return false;
  const pathOnly = value.split(/[?#]/)[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|svg|mp4|webm|m4v|mov|mp3|mpeg|m3u8)(\?|#|$)/i.test(pathOnly)) return true;
  if (value.includes('rmn-sign=')) return true;
  return false;
};

const walkJsonCollectMediaUrls = (
  node: unknown,
  out: string[],
  seen: Set<string>,
  depth: number,
  maxDepth: number,
): void => {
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

const trimOrUndefined = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
};

const camelCaseToReadable = (str: string): string => {
  const trimmed = str.trim();
  if (!trimmed) return trimmed;
  // Preserve labels that are already human-readable (e.g. IAB display names).
  if (/\s/.test(trimmed)) return trimmed;

  return trimmed
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/^./, match => match.toUpperCase())
    .trim();
};

const readMetadataField = (metadata: unknown, key: string): string | undefined => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return undefined;
  const record = metadata as Record<string, unknown>;
  return trimOrUndefined(record[key]);
};

const readNativeCardConfigVariable = (
  variables: Array<{ name?: string | null; value?: string | null }> | null | undefined,
  ...keys: string[]
): string | undefined => {
  if (!variables?.length) return undefined;
  const normalized = new Map(
    variables
      .filter(v => v?.name)
      .map(v => [String(v.name).toLowerCase(), trimOrUndefined(v.value)]),
  );
  for (const key of keys) {
    const val = normalized.get(key.toLowerCase());
    if (val) return val;
  }
  return undefined;
};

const collectFirstMediaUrl = (node: unknown): string | undefined => {
  const out: string[] = [];
  const seen = new Set<string>();
  walkJsonCollectMediaUrls(node, out, seen, 0, 6);
  return out[0];
};

const resolveNativeCardMediaUrl = (card: NativeCard): string | undefined => {
  const directUrl = trimOrUndefined(card.assetUrl);
  if (directUrl) return directUrl;

  const fromConfig = readNativeCardConfigVariable(
    card.nativeCardConfig?.variables ?? undefined,
    'video_url',
    'videoUrl',
    'image_url',
    'imageUrl',
    'creative_url',
    'img_main',
  );
  if (fromConfig && isLikelyMediaAssetUrl(fromConfig)) return fromConfig;

  const fromTemplateVars = collectFirstMediaUrl(card.nativeTemplateVariables);
  if (fromTemplateVars) return fromTemplateVars;

  const fromMetadata = collectFirstMediaUrl(card.metadata);
  if (fromMetadata) return fromMetadata;

  return undefined;
};

export const isVideoUrl = (url: string): boolean =>
  /\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(url.split(/[?#]/)[0]);

const resolveNativeCardDimensionsLabel = (card: NativeCard): string | undefined => {
  const width = card.mainImageWidth;
  const height = card.mainImageHeight;
  if (width && height) {
    return `${width} × ${height}`;
  }

  const metadata = card.metadata;
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const record = metadata as Record<string, unknown>;
    const metaWidth = record.mainImageWidth ?? record.width;
    const metaHeight = record.mainImageHeight ?? record.height;
    if (typeof metaWidth === 'number' && typeof metaHeight === 'number') {
      return `${metaWidth} × ${metaHeight}`;
    }
  }

  return undefined;
};

const resolveCardDetailLabel = (cardIndex: number): string => {
  return cardIndex === 0 ? 'Featured' : `Card ${cardIndex + 1}`;
};

const isLeadTemplateType = (raw: string | null | undefined): boolean =>
  String(raw ?? '')
    .trim()
    .toUpperCase() === 'LEAD';

const mapStoredVariables = (
  card: NativeCard,
): Array<{ name: string; value?: string }> | undefined => {
  const raw = card.nativeCardConfig?.variables ?? [];
  const mapped = raw
    .filter(v => v?.name)
    .map(v => ({
      name: String(v.name),
      value: trimOrUndefined(v.value),
    }));
  return mapped.length ? mapped : undefined;
};

const nativeCardHasUsableContent = (view: NativeCardDetailView): boolean => {
  if (view.headline || view.description || view.destinationUrl || view.imageUrl) return true;
  return Boolean(view.variables?.some(v => v.value));
};

const mapNativeCardToDetailView = (
  card: NativeCard,
  cardIndex: number,
  creative: UnifiedCreative,
  labelOverride?: string,
): NativeCardDetailView => {
  const variables = card.nativeCardConfig?.variables ?? undefined;
  const ctaFallback = trimOrUndefined(creative.callToAction);
  const urlFallback = trimOrUndefined(creative.destinationUrl);
  const templateType = trimOrUndefined(card.nativeCardConfig?.templateType);

  const headline =
    trimOrUndefined(card.headline) ??
    readNativeCardConfigVariable(variables, 'heading', 'headline') ??
    trimOrUndefined(creative.headline);

  const description =
    trimOrUndefined(card.description) ??
    readNativeCardConfigVariable(variables, 'description', 'primary_text', 'primaryText') ??
    trimOrUndefined(creative.description);

  const destinationUrl =
    readMetadataField(card.metadata, 'destinationUrl') ??
    readNativeCardConfigVariable(variables, 'destination_url', 'destinationUrl') ??
    urlFallback;

  const callToAction =
    readMetadataField(card.metadata, 'callToAction') ??
    readNativeCardConfigVariable(variables, 'cta', 'call_to_action', 'callToAction') ??
    ctaFallback;

  return {
    cardIndex,
    label: labelOverride ?? resolveCardDetailLabel(cardIndex),
    headline,
    description,
    destinationUrl,
    callToAction,
    imageUrl: resolveNativeCardMediaUrl(card),
    dimensionsLabel: resolveNativeCardDimensionsLabel(card),
    templateType,
    variables: mapStoredVariables(card),
  };
};

export const extractNativeCreativeCards = (creative: UnifiedCreative): NativeCreativeCardsResult => {
  let leadCard: NativeCardDetailView | null = null;
  const generalCards: NativeCardDetailView[] = [];
  let generalIndex = 0;

  (creative.nativeCards ?? []).forEach((card, idx) => {
    if (!card) return;
    const templateType = card.nativeCardConfig?.templateType;
    const view = mapNativeCardToDetailView(card, idx, creative);

    if (isLeadTemplateType(templateType)) {
      if (nativeCardHasUsableContent(view)) {
        leadCard = { ...view, label: 'Lead Form' };
      }
      return;
    }

    if (!nativeCardHasUsableContent(view)) return;
    generalCards.push({
      ...view,
      cardIndex: generalIndex,
      label: resolveCardDetailLabel(generalIndex),
    });
    generalIndex += 1;
  });

  return { leadCard, generalCards };
};

export const resolveLinkedPlacements = (creative: UnifiedCreative): LinkedPlacementChip[] => {
  const seen = new Set<string>();
  const chips: LinkedPlacementChip[] = [];

  (creative.placementAssets ?? []).forEach(asset => {
    if (!asset) return;
    const placementId = trimOrUndefined(asset.placementId);
    if (!placementId || seen.has(placementId)) return;
    seen.add(placementId);

    const label =
      trimOrUndefined(asset.placementName) ??
      trimOrUndefined(asset.channelName) ??
      placementId;

    chips.push({
      placementId,
      label,
      logoUrl: trimOrUndefined(asset.channelLogoUrl),
    });
  });

  return chips;
};

const formatLeadFieldValue = (raw: string | undefined): React.ReactNode => {
  if (!raw) return '—';
  if (isUrl(raw)) return raw;
  if (raw === 'true') return 'Yes';
  if (raw === 'false') return 'No';
  return raw;
};

const buildLeadTemplateVariables = (
  leadCard: NativeCardDetailView,
  iabLeadVariables: ReadonlyArray<OffsiteVariable>,
): OffsiteTemplateCardVariable[] => {
  const byPlaceholder = new Map<string, OffsiteVariable>();
  for (const v of iabLeadVariables) {
    if (v?.placeholder) byPlaceholder.set(v.placeholder, v);
  }

  return (leadCard.variables ?? []).map(stored => {
    const iab = byPlaceholder.get(stored.name);
    return {
      name: iab?.name ?? camelCaseToReadable(stored.name),
      placeholder: stored.name,
      type: iab?.assetType ?? null,
      question: iab?.question ?? null,
      mcqOptions: iab?.mcqOptions ?? null,
      isMultiSelect: iab?.isMultiSelect ?? null,
    };
  });
};

const buildLeadFormField = (
  variable: OffsiteTemplateCardVariable,
  storedValue: string | undefined,
  questionIndex?: number,
): LeadFormField => {
  const isMcq = isMcqTemplateVariable(variable);
  const isQuestionsSection = questionIndex != null;

  if (isQuestionsSection) {
    const displayName = getLeadQuestionDisplayLabel(variable);
    const field: LeadFormField = {
      label: `Q ${questionIndex + 1}`,
      value: displayName,
    };

    if (isMcq) {
      const selected = parseMcqMultiSelectValue(storedValue);
      const options = variable.mcqOptions ?? selected;
      if (options.length) {
        field.subFields = options.map(option => ({
          label: option,
          value: selected.includes(option) ? 'Selected' : '—',
        }));
      } else if (storedValue) {
        field.value = storedValue;
      }
    }

    return field;
  }

  return {
    label: camelCaseToReadable(variable.name),
    value: formatLeadFieldValue(storedValue),
  };
};

export const buildNativeLeadFormSections = (
  leadCard: NativeCardDetailView,
  iabLeadVariables: ReadonlyArray<OffsiteVariable> = [],
): LeadFormSection[] => {
  const storedByPlaceholder = new Map(
    (leadCard.variables ?? []).map(v => [v.name, v.value]),
  );
  const templateVars = buildLeadTemplateVariables(leadCard, iabLeadVariables);
  if (!templateVars.length) return [];

  const grouped = groupLeadVariablesByFieldCategory(templateVars, iabLeadVariables);
  const sections: LeadFormSection[] = [];
  let questionCounter = 0;

  for (const { label, value: category } of LEAD_FIELD_CATEGORY_OPTIONS) {
    const vars = grouped[category] ?? [];
    if (!vars.length) continue;

    const fields: LeadFormField[] = vars.map(variable => {
      const storedValue = storedByPlaceholder.get(variable.placeholder);
      if (category === LeadFieldCategory.Questions) {
        const field = buildLeadFormField(variable, storedValue, questionCounter);
        questionCounter += 1;
        return field;
      }
      return buildLeadFormField(variable, storedValue);
    });

    sections.push({ title: label, fields });
  }

  const uncategorized = grouped.UNCATEGORIZED ?? [];
  if (uncategorized.length) {
    sections.push({
      title: 'Other',
      fields: uncategorized.map(variable =>
        buildLeadFormField(variable, storedByPlaceholder.get(variable.placeholder)),
      ),
    });
  }

  return sections;
};

export const resolveNativeCardDetailViews = (creative: UnifiedCreative): NativeCardDetailView[] => {
  return extractNativeCreativeCards(creative).generalCards;
};

export const resolveNativeCardPreviewSlides = (creative: UnifiedCreative): NativePreviewSlide[] => {
  return resolveNativeCardDetailViews(creative)
    .filter((view): view is NativeCardDetailView & { imageUrl: string } => Boolean(view.imageUrl))
    .map(view => ({
      mediaUrl: view.imageUrl,
      mediaType: isVideoUrl(view.imageUrl) ? 'video' : 'image',
      label: view.headline ?? view.label,
      dimensionsLabel: view.dimensionsLabel,
    }));
};
