import {
  IabVariableCategory,
  LeadFieldCategory,
  OffsiteTemplateCardVariableType,
  OffsiteVariable,
} from 'types';
import {
  ingestApiConstraintsToConstraintValues,
  resolveIabVariableForNativeTab,
  type ConstraintValues,
} from '@/modules/creatives/submodules/template/helper/native-template-validation.helper';

/**
 * A single variable entry inside an offsite template `cards[i].variables[j]`.
 * Stored by `template-form.container#buildCardVariable`; backend echoes it back on `getTemplateById.cards`.
 */
export interface OffsiteTemplateCardVariable {
  name: string;
  /** Stable key used as `nativeCardConfigVariable.name` in mutation payload. */
  placeholder: string;
  /** Maps to `OffsiteTemplateCardVariableType` (TEXT | URL | IMAGE | VIDEO | BOOLEAN | NUMBER | MCQ). */
  type?: string | null;
  isRequired?: boolean | null;
  /** Authoring-side constraint map (from API `constraintValues` + `constraints[]`). */
  constraintValues?: ConstraintValues | null;
  /** MCQ prompt shown to end users. */
  question?: string | null;
  /** MCQ choice labels. */
  mcqOptions?: string[] | null;
  /** Whether multiple MCQ options can be selected. */
  isMultiSelect?: boolean | null;
  /** When true, MCQ options can be extended when filling the creative form. */
  isEditable?: boolean | null;
  /** Lead form section (Intro, Questions, Privacy, Thank You) when `formType` is LEAD. */
  leadFieldCategory?: string | null;
}

export interface OffsiteTemplateCard {
  formType: IabVariableCategory | string;
  variables: OffsiteTemplateCardVariable[];
}

/**
 * One entry of `OffsiteTemplateDto.channelConfiguration` — the (channel × adType × placement)
 * triple captured at template authoring time. Persisted by `template-form.container` as JSON;
 * we read it back here to drive the "Linked Placements" chips on the creative form.
 */
export interface OffsiteTemplateChannelPlacement {
  channelName: string;
  adType?: string;
  placementId: string;
  /** Display name from the ad platform (when populated on the template). */
  dspChannelName?: string;
  dspLogoUrl?: string;
  placementName?: string;
}

/** Parses `OffsiteTemplateDto.channelConfiguration` (JSON scalar) into a strongly-typed array. */
export function parseOffsiteTemplateChannelConfiguration(raw: unknown): OffsiteTemplateChannelPlacement[] {
  if (raw == null) return [];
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
  if (!Array.isArray(data)) return [];
  return data
    .filter((c): c is Record<string, unknown> => c != null && typeof c === 'object')
    .map(c => ({
      channelName: String(c.channelName ?? ''),
      adType: c.adType != null ? String(c.adType) : undefined,
      placementId: String(c.placementId ?? ''),
      dspChannelName:
        c.dspChannelName != null && String(c.dspChannelName).trim() !== '' ? String(c.dspChannelName).trim() : undefined,
      dspLogoUrl: c.dspLogoUrl != null && String(c.dspLogoUrl).trim() !== '' ? String(c.dspLogoUrl).trim() : undefined,
      placementName:
        c.placementName != null && String(c.placementName).trim() !== '' ? String(c.placementName).trim() : undefined,
    }))
    .filter(c => c.placementId.length > 0);
}

/** Parses `OffsiteTemplateDto.cards` (JSON scalar) into a strongly-typed array; tolerates string-encoded JSON. */
export function parseOffsiteTemplateCards(raw: unknown): OffsiteTemplateCard[] {
  if (raw == null) return [];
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
  if (!Array.isArray(data)) return [];
  return data
    .filter((c): c is Record<string, unknown> => c != null && typeof c === 'object')
    .map(c => {
      const variables = Array.isArray(c.variables)
        ? (c.variables as unknown[])
            .filter((v): v is Record<string, unknown> => v != null && typeof v === 'object')
            .map(v => {
              const placeholder = String(v.placeholder ?? v.variable ?? v.name ?? '');
              const fromNested: ConstraintValues =
                v.constraintValues != null && typeof v.constraintValues === 'object' && !Array.isArray(v.constraintValues)
                  ? Object.fromEntries(
                      Object.entries(v.constraintValues as Record<string, unknown>)
                        .filter(([, val]) => val != null && val !== '')
                        .map(([k, val]) => [k, typeof val === 'number' ? val : String(val)]),
                    )
                  : {};
              const fromConstraints = ingestApiConstraintsToConstraintValues(v.constraints);
              const merged: ConstraintValues = { ...fromNested, ...fromConstraints };
              const constraintValues = Object.keys(merged).length > 0 ? merged : undefined;
              const mcqOptions = Array.isArray(v.mcqOptions)
                ? (v.mcqOptions as unknown[]).map(opt => String(opt ?? '').trim()).filter(Boolean)
                : undefined;
              const leadFieldCategory =
                v.leadFieldCategory != null && String(v.leadFieldCategory).trim() !== ''
                  ? String(v.leadFieldCategory).trim()
                  : null;
              return {
                name: String(v.name ?? ''),
                placeholder,
                type: v.type == null ? null : String(v.type),
                isRequired: typeof v.isRequired === 'boolean' ? v.isRequired : null,
                constraintValues,
                question: v.question == null ? null : String(v.question),
                mcqOptions: mcqOptions?.length ? mcqOptions : undefined,
                isMultiSelect: typeof v.isMultiSelect === 'boolean' ? v.isMultiSelect : null,
                isEditable: typeof v.isEditable === 'boolean' ? v.isEditable : null,
                leadFieldCategory,
              };
            })
            .filter(v => v.placeholder.length > 0)
        : [];
      const formType = typeof c.formType === 'string' ? c.formType : String(c.formType ?? '');
      return { formType, variables };
    });
}

/** True for IAB form types that represent lead-generation cards. */
export function isLeadCard(card: OffsiteTemplateCard): boolean {
  return String(card.formType).toUpperCase() === IabVariableCategory.Lead;
}

/** Stable per-template card identifier. We index lead cards once and number GENERAL cards from 2 (`Card 2`, `Card 3`, …). */
export interface NativeCardTabDescriptor {
  /** Index back into the template's `cards` array. */
  cardIndex: number;
  /** UI key: 'lead' | 'featured' | 'card-<n>'. */
  key: string;
  /** Display label shown on the tab. */
  label: string;
  /** Underlying IAB form type. */
  formType: string;
  /** True when this is the (single) lead-generation tab. */
  isLead: boolean;
}

/**
 * Builds tab descriptors from a template's cards. There is at most one LEAD tab (rendered first as
 * "Lead Generation"); the rest are GENERAL cards labeled "Featured", "Card 2", "Card 3", ….
 */
export function buildCardTabDescriptors(cards: OffsiteTemplateCard[]): NativeCardTabDescriptor[] {
  const tabs: NativeCardTabDescriptor[] = [];
  let generalCount = 0;
  cards.forEach((card, idx) => {
    if (isLeadCard(card)) {
      tabs.push({
        cardIndex: idx,
        key: 'lead',
        label: 'Lead Generation',
        formType: String(card.formType),
        isLead: true,
      });
      return;
    }
    generalCount += 1;
    const label = generalCount === 1 ? 'Featured' : `Card ${generalCount}`;
    const key = generalCount === 1 ? 'featured' : `card-${generalCount}`;
    tabs.push({ cardIndex: idx, key, label, formType: String(card.formType), isLead: false });
  });
  // Sort so LEAD tab is first, matching screenshot.
  return tabs.sort((a, b) => Number(b.isLead) - Number(a.isLead) || a.cardIndex - b.cardIndex);
}

/**
 * Tab keys for native template authoring UI and save payload.
 * The lead tab is virtual when `createLeadForm` is true — it must not also appear in `cards`
 * (e.g. after hydrating an existing lead template from the API).
 */
export function buildNativeTemplateAuthoringTabKeys(
  createLeadForm: boolean,
  cards: ReadonlyArray<{ key: string }>,
): string[] {
  const generalKeys = cards.map(c => c.key).filter(k => k !== 'lead');
  return [...(createLeadForm ? ['lead'] : []), ...generalKeys];
}

/**
 * Lead-form variables come from the template as `{name, placeholder, type, isRequired}` only.
 * To group them into Intro/Questions/Privacy/Thank-You sections (as in the design) we look up
 * `leadFieldCategory` from the freshly fetched IAB variables (matched by stable `placeholder` key).
 */
export interface LeadFieldGroupedVariable extends OffsiteTemplateCardVariable {
  leadFieldCategory: LeadFieldCategory | null;
}

/** Label shown in the lead form Questions list. MCQ uses `question`; other fields use `name`. */
export function getLeadQuestionDisplayLabel(v: OffsiteTemplateCardVariable): string {
  const type = normalizeCardVariableType(v.type);
  if (type === OffsiteTemplateCardVariableType.Mcq) {
    return v.question?.trim() || v.name;
  }
  return v.name;
}

export function isMcqTemplateVariable(v: Pick<OffsiteTemplateCardVariable, 'type'>): boolean {
  return normalizeCardVariableType(v.type) === OffsiteTemplateCardVariableType.Mcq;
}

/** Parses stored MCQ multi-select value (JSON array or comma-separated fallback). */
export function parseMcqMultiSelectValue(value: string | null | undefined): string[] {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item ?? '').trim()).filter(Boolean);
    }
  } catch {
    // fall through to comma-separated
  }
  return raw
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

/** Serializes MCQ multi-select selections for `nativeCardConfigVariable.value`. */
export function serializeMcqMultiSelectValue(selected: string[]): string {
  return JSON.stringify(selected);
}

/** Serializes editable MCQ choice labels into `nativeCardConfigVariable.value`. */
export function serializeEditableMcqOptionsValue(options: string[]): string {
  return JSON.stringify(options.map(item => item.trim()).filter(Boolean));
}

/** Parses editable MCQ options stored in `value` when the API round-trips JSON arrays. */
export function parseEditableMcqOptionsValue(value: string | null | undefined): string[] | null {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw || !raw.startsWith('[')) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.map(item => String(item ?? '').trim()).filter(Boolean);
  } catch {
    return null;
  }
}

export function groupLeadVariablesByFieldCategory(
  vars: OffsiteTemplateCardVariable[],
  iabLeadVariables: ReadonlyArray<OffsiteVariable>,
): Record<LeadFieldCategory | 'UNCATEGORIZED', LeadFieldGroupedVariable[]> {
  const byPlaceholder = new Map<string, OffsiteVariable>();
  for (const v of iabLeadVariables) {
    if (v?.placeholder) byPlaceholder.set(v.placeholder, v);
  }
  const groups: Record<string, LeadFieldGroupedVariable[]> = {
    [LeadFieldCategory.IntroScreen]: [],
    [LeadFieldCategory.Questions]: [],
    [LeadFieldCategory.PrivacyPolicy]: [],
    [LeadFieldCategory.ThankYouScreen]: [],
    UNCATEGORIZED: [],
  };
  for (const v of vars) {
    const iab = byPlaceholder.get(v.placeholder);
    const cat =
      (v.leadFieldCategory as LeadFieldCategory | undefined) ??
      (iab?.leadFieldCategory as LeadFieldCategory | undefined) ??
      null;
    const key = cat ?? 'UNCATEGORIZED';
    if (!groups[key]) groups[key] = [];
    const isMcq = isMcqTemplateVariable(v);
    groups[key].push({
      ...v,
      leadFieldCategory: cat,
      // Only enrich MCQ metadata from IAB when the template variable is actually MCQ.
      ...(isMcq
        ? {
            question: v.question ?? iab?.question ?? null,
            mcqOptions: v.mcqOptions ?? iab?.mcqOptions ?? null,
            isMultiSelect:
              typeof v.isMultiSelect === 'boolean' ? v.isMultiSelect : iab?.isMultiSelect ?? null,
            isEditable: typeof v.isEditable === 'boolean' ? v.isEditable : iab?.isEditable ?? null,
          }
        : {}),
    });
  }
  return groups as Record<LeadFieldCategory | 'UNCATEGORIZED', LeadFieldGroupedVariable[]>;
}

/** Heuristic for variable type → input rendering style. */
export function normalizeCardVariableType(raw: string | null | undefined): OffsiteTemplateCardVariableType | null {
  if (!raw) return null;
  const v = String(raw).toUpperCase();
  const allowed = Object.values(OffsiteTemplateCardVariableType) as string[];
  if (allowed.includes(v)) return v as OffsiteTemplateCardVariableType;
  return null;
}

export function isImageOrVideoVariable(type: string | null | undefined): boolean {
  const t = normalizeCardVariableType(type);
  return t === OffsiteTemplateCardVariableType.Image || t === OffsiteTemplateCardVariableType.Video;
}

export type OffsiteNativeAuthoringHydrationPlacement = { placement: string; adType: string };

export type OffsiteNativeHydrationVariableRef = {
  id: string;
  placeholder: string;
  variable?: string;
  category?: string | null;
  isRequired?: boolean | null;
};

/**
 * Builds native template authoring state from `getTemplateById` (`cards`, `channelConfiguration`)
 * plus the merged IAB variable catalog (match by `placeholder`).
 */
export function hydrateOffsiteNativeAuthoringFromTemplate(
  rawCards: unknown,
  rawChannelConfiguration: unknown,
  iabVariables: ReadonlyArray<OffsiteNativeHydrationVariableRef>,
): {
  cards: Array<{ key: string; label: string }>;
  selectedByTab: Record<string, string[]>;
  requiredOverrides: Record<string, Record<string, boolean>>;
  constraintValues: Record<string, ConstraintValues>;
  createLeadForm: boolean;
  placementAdByChannel: Record<string, OffsiteNativeAuthoringHydrationPlacement>;
} | null {
  const parsedCards = parseOffsiteTemplateCards(rawCards);
  if (!parsedCards.length) return null;

  const descriptors = buildCardTabDescriptors(parsedCards);
  const cards = descriptors.filter(d => !d.isLead).map(d => ({ key: d.key, label: d.label }));

  const selectedByTab: Record<string, string[]> = {};
  const requiredOverrides: Record<string, Record<string, boolean>> = {};
  const constraintValues: Record<string, ConstraintValues> = {};

  for (const desc of descriptors) {
    const card = parsedCards[desc.cardIndex];
    const ids: string[] = [];
    for (const tv of card.variables) {
      const row = resolveIabVariableForNativeTab(desc.key, tv.placeholder, iabVariables);
      if (!row) continue;
      ids.push(row.id);
      const required = typeof tv.isRequired === 'boolean' ? tv.isRequired : Boolean(row.isRequired ?? false);
      requiredOverrides[desc.key] = { ...(requiredOverrides[desc.key] ?? {}), [row.id]: required };
      if (tv.constraintValues && Object.keys(tv.constraintValues).length > 0) {
        constraintValues[row.id] = { ...(constraintValues[row.id] ?? {}), ...tv.constraintValues };
      }
    }
    selectedByTab[desc.key] = Array.from(new Set(ids));
  }

  const createLeadForm = descriptors.some(d => d.isLead);

  const placementRows = parseOffsiteTemplateChannelConfiguration(rawChannelConfiguration);
  const placementAdByChannel: Record<string, OffsiteNativeAuthoringHydrationPlacement> = {};
  for (const row of placementRows) {
    if (!row.channelName || !row.placementId) continue;
    placementAdByChannel[row.channelName] = {
      placement: row.placementId,
      adType: row.adType != null ? String(row.adType) : '',
    };
  }

  return { cards, selectedByTab, requiredOverrides, constraintValues, createLeadForm, placementAdByChannel };
}

/**
 * After the user edits the **Featured** card’s variable list, mirror that list onto every
 * other GENERAL card tab so Featured drives the shared baseline across cards.
 * Other cards may diverge again when edited on their own tab.
 */
export function broadcastFeaturedVariablesToOtherGeneralTabs(
  selectedByTab: Record<string, string[]>,
  nonFeaturedCardKeys: readonly string[],
  nextFeaturedIds: readonly string[],
): Record<string, string[]> {
  const next: Record<string, string[]> = { ...selectedByTab, featured: [...nextFeaturedIds] };
  for (const k of nonFeaturedCardKeys) {
    next[k] = [...nextFeaturedIds];
  }
  return next;
}

/**
 * After the user edits **Featured** required flags, mirror that map onto every other GENERAL card tab.
 * Other cards may diverge again when edited on their own tab.
 */
export function broadcastFeaturedRequiredToOtherGeneralTabs(
  requiredOverrides: Record<string, Record<string, boolean>>,
  nonFeaturedCardKeys: readonly string[],
  nextFeaturedRequired: Record<string, boolean>,
): Record<string, Record<string, boolean>> {
  const next: Record<string, Record<string, boolean>> = {
    ...requiredOverrides,
    featured: { ...nextFeaturedRequired },
  };
  for (const k of nonFeaturedCardKeys) {
    next[k] = { ...nextFeaturedRequired };
  }
  return next;
}
