import { AudioCardInput, UnifiedCreativeInput, UnifiedPlacementAssetInput, VideoCardInput } from 'types';

/** Form state for `videoCard`; duration may be edited as a string in inputs. */
export type UnifiedVideoCardFormInput = Partial<
  Omit<VideoCardInput, 'duration'> & {
    duration?: number | string;
  }
>;

/** Form state for `audioCard`; duration may be edited as a string in inputs. */
export type UnifiedAudioCardFormInput = Omit<AudioCardInput, 'duration'> & {
  duration?: number | string;
};

/** Display form row; `isPlacementChecked` is client-only and stripped on API payload (assets without URL are omitted). */
export type UnifiedPlacementAssetFormRow = UnifiedPlacementAssetInput & {
  /** UI / validation; stripped before GraphQL (API uses `creativeSize`). */
  dimensions?: string;
  isPlacementChecked?: boolean;
  mainImageWidth?: number;
  mainImageHeight?: number;
};

export interface UnifiedNativeCardInput {
  assetUrl?: string;
  description?: string;
  headline?: string;
  metadata?: JSON;
  /** Form / Carter flow; mirrors `NativeCardInput.placementId`. */
  placementId?: string;
  /** Serialized or structured template vars; mirrors `NativeCardInput.nativeTemplateVariables`. */
  nativeTemplateVariables?: JSON | string | Record<string, unknown>;
  templateId?: string;
  templateName?: string;
}

export interface UnifiedProductCardInput {
  assetUrl?: string;
  description?: string;
  id?: string;
  metadata?: JSON;
  name?: string;
  price?: string;
  rating?: string;
}

/** Offsite native template picker + dynamic variables (unified form); synced into placementAssets for API. */
export interface NativeOffsiteTemplateFormState {
  templateId?: string;
  variables?: Record<string, unknown>;
}

/** Editing mode of the Native creative — "upload" preserves the legacy image-per-placement flow, "templates" drives `nativeCards[].nativeCardConfig`. */
export type NativeCreativeAuthoringMode = 'upload' | 'templates';

/**
 * Native cards form state (one entry per template card). `placeholder` is the stable variable
 * identifier and becomes `nativeCardConfigVariable.name` in the payload.
 */
export interface NativeCardConfigFormVariable {
  /** Stable variable key (a.k.a. placeholder); mirrors `NativeCardConfigVariableInput.name`. */
  name: string;
  /** Display label captured at template-resolution time so we don't refetch on every render. */
  displayName?: string;
  /** Current value entered by the user. */
  value?: string;
  /** Type hint sourced from the template card variable, drives the input rendering. */
  type?: string | null;
  isRequired?: boolean | null;
  /** Template-driven limits (e.g. `maxLength`); mirrored from offsite template `cards[].variables`. */
  constraintValues?: Record<string, number | string> | null;
  /** MCQ prompt (lead questions). */
  question?: string | null;
  /** MCQ choice labels. */
  mcqOptions?: string[] | null;
  /** Whether multiple MCQ options can be selected. */
  isMultiSelect?: boolean | null;
  /** When true, MCQ choice labels can be extended in the creative form. */
  isEditable?: boolean | null;
}

export interface NativeCardConfigFormCard {
  templateType: string;
  variables: NativeCardConfigFormVariable[];
}

/** UI state for the new "Templates" authoring mode (Native ads only). */
export interface NativeCardConfigFormState {
  /** Currently selected offsite template id. */
  templateId?: string;
  /** Resolved per-card variable values keyed by tab key (e.g. 'lead' | 'featured' | 'card-2'). */
  cardsByKey?: Record<string, NativeCardConfigFormCard>;
}

/** Form values: GraphQL input fields plus UI-only extensions; overrides widen/narrow a few keys vs `UnifiedCreativeInput`. */
export type UnifiedCreativeFormInput = Partial<
  Omit<UnifiedCreativeInput, 'assetUrl' | 'audioCard' | 'nativeCards' | 'placementAssets' | 'productCard' | 'videoCard'>
> & {
  assetUrl?: string | string[];
  assetUrlByAdType?: Record<string, string | string[]>;
  nativeCards?: Array<UnifiedNativeCardInput>;
  productCard?: UnifiedProductCardInput;
  placementAssets?: Array<UnifiedPlacementAssetFormRow>;
  placementAssetByAdType?: Record<string, Array<UnifiedPlacementAssetInput>>;
  displayEnabledPlacementIds?: Array<string>;
  /** Native offsite template picker + dynamic variables (Creative Upload). */
  nativeOffsiteTemplate?: NativeOffsiteTemplateFormState;
  /** "upload" (legacy image-per-placement) vs "templates" (new cards-based) authoring mode for Native creatives. */
  nativeAuthoringMode?: NativeCreativeAuthoringMode;
  /** Active tab in the unified display form — client-only, stripped on submit. */
  displayCreativeMode?: 'upload-asset' | 'html5' | 'third-party';
  /** Form state for the cards-based Native authoring flow. */
  nativeCardsConfig?: NativeCardConfigFormState;
  formFieldsByAdType?: Record<
    string,
    {
      headline?: string;
      description?: string;
      body?: string;
      callToAction?: string;
      clickUrl?: string;
      trackingUrl?: string;
      destinationUrl?: string;
      conversionEventType?: string;
    }
  >;
  videoCard?: UnifiedVideoCardFormInput;
  audioCard?: UnifiedAudioCardFormInput;
};
