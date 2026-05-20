import {
  IabVariableCategory,
  LeadFieldCategory,
  OffsiteTemplateCardVariableType,
  OffsiteVariable,
} from 'types';
import {
  ingestApiConstraintsToConstraintValues,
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
  /** Maps to `OffsiteTemplateCardVariableType` (TEXT | URL | IMAGE | VIDEO | BOOLEAN | NUMBER). */
  type?: string | null;
  isRequired?: boolean | null;
  /** Authoring-side constraint map (from API `constraintValues` + `constraints[]`). */
  constraintValues?: ConstraintValues | null;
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
              return {
                name: String(v.name ?? ''),
                placeholder,
                type: v.type == null ? null : String(v.type),
                isRequired: typeof v.isRequired === 'boolean' ? v.isRequired : null,
                constraintValues,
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
 * Lead-form variables come from the template as `{name, placeholder, type, isRequired}` only.
 * To group them into Intro/Questions/Privacy/Thank-You sections (as in the design) we look up
 * `leadFieldCategory` from the freshly fetched IAB variables (matched by stable `placeholder` key).
 */
export interface LeadFieldGroupedVariable extends OffsiteTemplateCardVariable {
  leadFieldCategory: LeadFieldCategory | null;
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
    const cat = (iab?.leadFieldCategory as LeadFieldCategory | undefined) ?? null;
    const key = cat ?? 'UNCATEGORIZED';
    if (!groups[key]) groups[key] = [];
    groups[key].push({ ...v, leadFieldCategory: cat });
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
  requiredOverrides: Record<string, boolean>;
  constraintValues: Record<string, ConstraintValues>;
  createLeadForm: boolean;
  placementAdByChannel: Record<string, OffsiteNativeAuthoringHydrationPlacement>;
} | null {
  const parsedCards = parseOffsiteTemplateCards(rawCards);
  if (!parsedCards.length) return null;

  const descriptors = buildCardTabDescriptors(parsedCards);
  const cards = descriptors.map(d => ({ key: d.key, label: d.label }));

  const selectedByTab: Record<string, string[]> = {};
  const requiredOverrides: Record<string, boolean> = {};
  const constraintValues: Record<string, ConstraintValues> = {};

  const byPlaceholder = new Map<string, OffsiteNativeHydrationVariableRef>();
  for (const row of iabVariables) {
    if (row.placeholder) byPlaceholder.set(row.placeholder, row);
    if (row.variable && row.variable !== row.placeholder) {
      byPlaceholder.set(row.variable, row);
    }
  }

  for (const desc of descriptors) {
    const card = parsedCards[desc.cardIndex];
    const ids: string[] = [];
    for (const tv of card.variables) {
      const row = byPlaceholder.get(tv.placeholder);
      if (!row) continue;
      ids.push(row.id);
      const required = typeof tv.isRequired === 'boolean' ? tv.isRequired : Boolean(row.isRequired ?? false);
      requiredOverrides[row.id] = required;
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
