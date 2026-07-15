import React, { useMemo, useState } from 'react';
import {
  CarterInput,
  CarterMultiSelect,
  CarterRadioGroup,
  CarterSelect,
  Typography,
  carterColors,
} from 'shyftlabs-dsl';
import { Check, Plus, X } from 'lucide-react';
import { LeadFieldCategory, OffsiteTemplateCardVariableType, OffsiteVariable } from 'types';
import Field from '@/components/field/field.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import { showAlert } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import {
  LEAD_FIELD_CATEGORY_OPTIONS,
  MAX_MCQ_OPTIONS,
  MCQ_CARD_SELECTION_MAX_OPTIONS,
  MIN_MCQ_OPTIONS,
} from '@/modules/creatives/submodules/template/constants/template-form.constants';
import {
  resolveConstraintValueForInput,
  normalizeVariableType,
  buildImageConstraintUploadHint,
  validateImageFileSizeAgainstConstraints,
  validateImageDimensionsAgainstConstraints,
  hasImageConstraints,
} from '@/modules/creatives/submodules/template/helper/native-template-validation.helper';
import { readImageDimensionsFromFile } from '@/modules/social-campaign-forms/helpers/placement-media-picker.helper';
import {
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import type {
  NativeCardConfigFormCard,
  NativeCardConfigFormVariable,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import UnifiedCreativeAssetPreview from '../common/unified-creative-asset-preview/unified-creative-asset-preview.component';
import { filterCardVariablesForDv360Display } from '../../../utils/dv360-native-creative.util';
import {
  getLeadQuestionDisplayLabel,
  groupLeadVariablesByFieldCategory,
  isImageOrVideoVariable,
  parseEditableMcqOptionsValue,
  parseMcqMultiSelectValue,
  serializeMcqMultiSelectValue,
  type OffsiteTemplateCardVariable,
  type OffsiteTemplateChannelPlacement,
} from '../../../utils/native-cards-template.util';
import styles from './unified-native-cards-form.module.scss';

/**
 * Placeholder component for the `component` slot of `CarterTabType`.
 * The panel content is rendered outside `CarterTabs` (driven by `activeTabKey`) so that
 * controlled inputs aren't unmounted/remounted on every keystroke — using a stable module-level
 * reference here prevents `CarterTabs` from churning the inner subtree.
 */
export const EmptyTabPanel: React.FC = () => null;

export type UnifiedNativeCardsFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

/** Friendly label for placement chips; falls back to the raw id when no name is available. */
function getPlacementChipLabel(placement: UnifiedDisplayPlacementEntry): string {
  return String(placement.placementName ?? placement.placementId ?? '').trim();
}

/** A single placement entry rendered as a chip on the cards form. */
type LinkedPlacement = { placementId: string; label: string; logoUrl?: string };

type PlacementEnrichment = { logoUrl?: string; label?: string };

/** Build a `placementId → {logoUrl, label}` lookup from the ad item's channel groups. */
function indexEnrichmentByPlacementId(channelGroups: UnifiedDisplayChannelGroup[]): Map<string, PlacementEnrichment> {
  const lookup = new Map<string, PlacementEnrichment>();
  for (const group of channelGroups) {
    const logoUrl = group?.channelLogo ?? undefined;
    for (const p of group?.placements ?? []) {
      const pid = String(p?.placementId ?? '').trim();
      if (!pid) continue;
      const label = getPlacementChipLabel(p) || undefined;
      lookup.set(pid, { logoUrl, label });
    }
  }
  return lookup;
}

function resolveLinkedPlacementLabel(
  entry: OffsiteTemplateChannelPlacement,
  enrichment: Map<string, PlacementEnrichment>,
): string {
  const placementId = String(entry?.placementId ?? '').trim();
  const enriched = enrichment.get(placementId);
  if (enriched?.label) return enriched.label;

  const fromTemplate = String(entry.placementName ?? '').trim();
  if (fromTemplate) return fromTemplate;

  const dspName = String(entry.dspChannelName ?? '').trim();
  if (dspName) return dspName;

  return placementId;
}

function resolveLinkedPlacementLogo(
  entry: OffsiteTemplateChannelPlacement,
  enrichment: Map<string, PlacementEnrichment>,
): string | undefined {
  const placementId = String(entry?.placementId ?? '').trim();
  const enriched = enrichment.get(placementId);
  if (enriched?.logoUrl) return enriched.logoUrl;
  const fromTemplate = String(entry.dspLogoUrl ?? '').trim();
  if (fromTemplate) return fromTemplate;
  return undefined;
}

/**
 * Build the chips shown under "Linked Placements" on the cards form. Driven by the placements
 * declared on the selected template's `channelConfiguration`. The ad item's `channelGroups` label
 * wins when that placement is selected there; otherwise we use `getTemplateById` fields on each
 * row (`placementName`, then `dspChannelName`), then `placementId` only if the API omitted names.
 */
export function buildLinkedPlacements(
  templateChannelConfig: OffsiteTemplateChannelPlacement[],
  channelGroups: UnifiedDisplayChannelGroup[],
): LinkedPlacement[] {
  if (!templateChannelConfig?.length) return [];
  const enrichment = indexEnrichmentByPlacementId(channelGroups);
  const seen = new Set<string>();
  const out: LinkedPlacement[] = [];
  for (const entry of templateChannelConfig) {
    const placementId = String(entry?.placementId ?? '').trim();
    if (!placementId || seen.has(placementId)) continue;
    seen.add(placementId);
    out.push({
      placementId,
      label: resolveLinkedPlacementLabel(entry, enrichment),
      logoUrl: resolveLinkedPlacementLogo(entry, enrichment),
    });
  }
  return out;
}

function parseMaxLengthConstraint(
  constraintValues: NativeCardConfigFormVariable['constraintValues'],
): number | undefined {
  const raw = resolveConstraintValueForInput(constraintValues ?? undefined, 'maxLength');
  if (raw == null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.floor(n);
}

function isNativeCardVariableValueFilled(variable: NativeCardConfigFormVariable): boolean {
  if (isMcqOptionsEditable(variable) && normalizeVariableType(variable.type) === OffsiteTemplateCardVariableType.Mcq) {
    const options = (variable.mcqOptions ?? []).map(opt => opt.trim()).filter(Boolean);
    return options.length >= MIN_MCQ_OPTIONS;
  }
  const trimmed = typeof variable.value === 'string' ? variable.value.trim() : variable.value;
  return Boolean(trimmed);
}

/** Per-tab completion flag for the tab indicator dot — green only when every required variable has a value. */
export function isCardComplete(card: NativeCardConfigFormCard | undefined): boolean {
  if (!card?.variables?.length) return false;

  const requiredVariables = card.variables.filter(v => v.isRequired);
  if (requiredVariables.length === 0) return true;

  return requiredVariables.every(v => isNativeCardVariableValueFilled(v));
}

/** True when the creative author can add/edit MCQ choice labels for this variable. */
function isMcqOptionsEditable(variable: NativeCardConfigFormVariable): boolean {
  return variable.isEditable === true;
}

/** Ensures the options editor always has at least {@link MIN_MCQ_OPTIONS} rows to edit. */
function resolveMcqEditorOptions(options: string[] | null | undefined): string[] {
  const seeded = Array.isArray(options) ? [...options] : [];
  while (seeded.length < MIN_MCQ_OPTIONS) seeded.push('');
  return seeded;
}

/** Non-empty option labels used for read-only selection UI. */
function resolveMcqOptionChips(options: string[] | null | undefined): string[] {
  return (options ?? []).map(opt => opt.trim()).filter(Boolean);
}

function buildFormVariableFromTemplate(
  v: OffsiteTemplateCardVariable,
  stored: NativeCardConfigFormVariable | undefined,
): NativeCardConfigFormVariable {
  const baseEditable =
    typeof stored?.isEditable === 'boolean'
      ? stored.isEditable
      : typeof v.isEditable === 'boolean'
      ? v.isEditable
      : undefined;
  const parsedOptionsFromValue =
    stored?.value && baseEditable === true ? parseEditableMcqOptionsValue(stored.value) : null;
  const mcqOptions =
    stored?.mcqOptions ??
    (parsedOptionsFromValue?.length ? parsedOptionsFromValue : undefined) ??
    v.mcqOptions ??
    undefined;

  if (stored) {
    return {
      ...stored,
      type: stored.type ?? v.type ?? null,
      displayName: stored.displayName ?? v.name,
      isRequired: stored.isRequired ?? v.isRequired ?? false,
      constraintValues: stored.constraintValues ?? v.constraintValues ?? undefined,
      question: stored.question ?? v.question ?? undefined,
      mcqOptions,
      isMultiSelect: typeof stored.isMultiSelect === 'boolean' ? stored.isMultiSelect : v.isMultiSelect ?? undefined,
      isEditable: baseEditable,
    };
  }
  return {
    name: v.placeholder,
    displayName: v.name,
    value: '',
    type: v.type,
    isRequired: v.isRequired,
    constraintValues: v.constraintValues ?? undefined,
    question: v.question ?? undefined,
    mcqOptions: v.mcqOptions ?? undefined,
    isMultiSelect: v.isMultiSelect ?? undefined,
    isEditable: v.isEditable ?? undefined,
  };
}

type McqCardSelectionProps = {
  options: string[];
  isMulti: boolean;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

/** Card-based MCQ picker — flex column; multi-select toggles cards, single-select picks one. */
const McqCardSelection: React.FC<McqCardSelectionProps> = ({ options, isMulti, value, disabled, onChange, onBlur }) => {
  const selectedValues = isMulti ? parseMcqMultiSelectValue(value) : value ? [value] : [];

  const handleSelect = (option: string) => {
    if (disabled) return;

    if (isMulti) {
      const next = selectedValues.includes(option)
        ? selectedValues.filter(item => item !== option)
        : [...selectedValues, option];
      onChange(serializeMcqMultiSelectValue(next));
    } else {
      onChange(value === option ? '' : option);
    }
    onBlur?.();
  };

  return (
    <div
      className={styles.mcq_card_list}
      role={isMulti ? 'group' : 'radiogroup'}
      aria-label={isMulti ? 'Select one or more options' : 'Select one option'}
    >
      {options.map((option, index) => {
        const selected = selectedValues.includes(option);
        return (
          <button
            key={option}
            type="button"
            role={isMulti ? 'checkbox' : 'radio'}
            aria-checked={selected}
            className={styles.mcq_option_card}
            data-selected={selected}
            disabled={disabled}
            onClick={() => handleSelect(option)}
          >
            <span className={styles.mcq_option_card_content}>
              <span className={styles.mcq_option_index_chip}>
                <Typography variant="caption-semibold" color={carterColors['brand-700']}>
                  {index + 1}
                </Typography>
              </span>
              <Typography
                variant="body-medium"
                color={selected ? carterColors['brand-700'] : carterColors['text-900']}
                fontWeight="Semibold"
              >
                {option}
              </Typography>
            </span>
            {selected ? (
              <span className={styles.mcq_option_check} aria-hidden>
                <Check size={16} strokeWidth={2.5} color={carterColors['brand-700']} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};

type McqDropdownSelectionProps = {
  options: string[];
  isMulti: boolean;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

/** Select / multi-select dropdown for MCQ fields with more than {@link MCQ_CARD_SELECTION_MAX_OPTIONS} choices. */
const McqDropdownSelection: React.FC<McqDropdownSelectionProps> = ({
  options,
  isMulti,
  value,
  disabled,
  onChange,
  onBlur,
}) => {
  const selectOptions = useMemo(() => options.map(opt => ({ label: opt, value: opt })), [options]);

  if (isMulti) {
    const selected = parseMcqMultiSelectValue(value);
    return (
      <CarterMultiSelect
        options={options}
        value={selected}
        disabled={disabled}
        isOptionEqualToValue={(opt, val) => opt === val}
        onChange={(_e, selectedValues) => {
          onChange(serializeMcqMultiSelectValue(selectedValues));
          onBlur?.();
        }}
        renderItem={item => <Typography>{item}</Typography>}
        placeholder="Select an option"
      />
    );
  }

  return (
    <CarterSelect
      options={selectOptions}
      readOnly
      value={value}
      fallbackLabel={value || undefined}
      onChange={e => {
        onChange(String(e.target.value ?? ''));
        onBlur?.();
      }}
      placeholder="Select an option"
      disabled={disabled}
    />
  );
};

/**
 * Editable MCQ — numbered option rows with add/remove (product-approved layout).
 * The author defines what options appear in the lead form; selection happens at runtime.
 */
const McqConfigurableOptions: React.FC<{
  options: string[];
  disabled?: boolean;
  label: string;
  requiredMark: string;
  hideLabel?: boolean;
  errorMessage?: string;
  onChange: (options: string[]) => void;
}> = ({ options, disabled, label, requiredMark, hideLabel, errorMessage, onChange }) => {
  const editorOptions = resolveMcqEditorOptions(options);
  const canAdd = editorOptions.length < MAX_MCQ_OPTIONS;
  const canRemove = editorOptions.length > MIN_MCQ_OPTIONS;

  const handleOptionChange = (index: number, nextValue: string) => {
    const next = [...editorOptions];
    next[index] = nextValue;
    onChange(next);
  };

  const handleAddOption = () => {
    if (!canAdd) return;
    onChange([...editorOptions, '']);
  };

  const handleRemoveOption = (index: number) => {
    if (!canRemove) return;
    onChange(editorOptions.filter((_, i) => i !== index));
  };

  return (
    <Field label={hideLabel ? undefined : `${label}${requiredMark ? ' *' : ''}`} errorMessage={errorMessage}>
      <div className={styles.mcq_configure_list}>
        {editorOptions.map((option, index) => (
          <div key={index} className={styles.mcq_configure_row}>
            <span className={styles.mcq_option_index_chip}>
              <Typography variant="caption-semibold" color={carterColors['brand-700']}>
                {index + 1}
              </Typography>
            </span>
            <CarterInput
              value={option}
              placeholder="Enter option"
              disabled={disabled}
              onChange={({ target }) => handleOptionChange(index, target.value)}
            />
            {canRemove ? (
              <button
                type="button"
                className={styles.mcq_configure_remove}
                aria-label={`Remove option ${index + 1}`}
                disabled={disabled}
                onClick={() => handleRemoveOption(index)}
              >
                <X size={16} color={carterColors['brand-600']} />
              </button>
            ) : (
              <span className={styles.mcq_configure_remove_spacer} aria-hidden />
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        className={styles.mcq_configure_add}
        disabled={disabled || !canAdd}
        title={canAdd ? undefined : `Maximum ${MAX_MCQ_OPTIONS} options allowed`}
        onClick={handleAddOption}
      >
        <Plus size={16} color={carterColors['brand-600']} />
        <Typography variant="body-medium" color={carterColors['brand-700']} fontWeight="Semibold">
          Add Option
        </Typography>
      </button>
    </Field>
  );
};

/** Renders an individual variable using the same input style as the rest of the unified form. */
const NativeCardVariableField: React.FC<{
  variable: NativeCardConfigFormVariable;
  disabled?: boolean;
  onChange: (value: string) => void;
  onMcqOptionsChange?: (options: string[]) => void;
  hideLabel?: boolean;
  uploadHint?: string;
  errorMessage?: string;
  onFocus?: () => void;
  onBlur?: () => void;
}> = ({ variable, disabled, onChange, onMcqOptionsChange, hideLabel, uploadHint, errorMessage, onFocus, onBlur }) => {
  const mediaService = useMemo(() => new MediaService(), []);
  const [isUploading, setIsUploading] = useState(false);
  const label = variable.displayName || variable.name;
  const requiredMark = variable.isRequired ? '*' : '';
  const resolvedType = normalizeVariableType(variable.type);
  /** API often omits `type` on `nativeCardConfig.variables`; keep Yes/No for known boolean-style fields. */
  const isBooleanVariable =
    resolvedType === OffsiteTemplateCardVariableType.Boolean ||
    (!resolvedType && /\bsponsored\b/i.test(`${variable.displayName ?? ''} ${variable.name ?? ''}`));
  const value = typeof variable.value === 'string' ? variable.value : '';
  const maxLen =
    resolvedType === OffsiteTemplateCardVariableType.Text ||
    resolvedType === OffsiteTemplateCardVariableType.Url ||
    (resolvedType == null && !isBooleanVariable)
      ? parseMaxLengthConstraint(variable.constraintValues)
      : undefined;

  if (isBooleanVariable) {
    return (
      <div className={styles.boolean_field}>
        <Field label={hideLabel ? undefined : `${label}${requiredMark ? ' *' : ''}`} errorMessage={errorMessage}>
          <CarterRadioGroup
            radioFirst
            options={[
              { label: 'No', value: 'false' },
              { label: 'Yes', value: 'true' },
            ]}
            value={value === 'true' ? 'true' : 'false'}
            onValueChange={v => {
              onChange(String(v));
              onBlur?.();
            }}
            disabled={disabled}
            textProps={{
              fontWeight: '500',
              fontSize: '14px',
            }}
          />
        </Field>
      </div>
    );
  }

  if (resolvedType === OffsiteTemplateCardVariableType.Number) {
    return (
      <Field label={hideLabel ? undefined : `${label}${requiredMark ? ' *' : ''}`} errorMessage={errorMessage}>
        <CarterInput
          type="number"
          value={value}
          disabled={disabled}
          placeholder="0"
          min={0}
          onKeyDown={e => /^[+\-eE]$/.test(e.key) && e.preventDefault()}
          onChange={({ target }) => onChange(target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      </Field>
    );
  }

  if (resolvedType === OffsiteTemplateCardVariableType.Mcq) {
    const mcqLabel = variable.question?.trim() || label;
    const selectionOptions = resolveMcqOptionChips(variable.mcqOptions);
    const isMulti = Boolean(variable.isMultiSelect);
    const canEditOptions = isMcqOptionsEditable(variable);
    const useDropdown = selectionOptions.length > MCQ_CARD_SELECTION_MAX_OPTIONS;

    if (canEditOptions && onMcqOptionsChange) {
      return (
        <div className={styles.mcq_field_span}>
          <McqConfigurableOptions
            options={variable.mcqOptions ?? []}
            disabled={disabled}
            label={mcqLabel}
            requiredMark={requiredMark}
            hideLabel={hideLabel}
            errorMessage={errorMessage}
            onChange={onMcqOptionsChange}
          />
        </div>
      );
    }

    return (
      <div className={styles.mcq_field_span}>
        <Field label={hideLabel ? undefined : `${mcqLabel}${requiredMark ? ' *' : ''}`} errorMessage={errorMessage}>
          {useDropdown ? (
            <McqDropdownSelection
              options={selectionOptions}
              isMulti={isMulti}
              value={value}
              disabled={disabled}
              onChange={onChange}
              onBlur={onBlur}
            />
          ) : (
            <McqCardSelection
              options={selectionOptions}
              isMulti={isMulti}
              value={value}
              disabled={disabled}
              onChange={onChange}
              onBlur={onBlur}
            />
          )}
        </Field>
      </div>
    );
  }

  const handleImageFileSelect = async (files: FileList) => {
    const file = files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      if (resolvedType === OffsiteTemplateCardVariableType.Image && hasImageConstraints(variable.constraintValues)) {
        const sizeErr = validateImageFileSizeAgainstConstraints(file.size, variable.constraintValues, label);
        if (sizeErr) {
          showAlert({ title: sizeErr, variant: 'danger' });
          return;
        }
        const dims = await readImageDimensionsFromFile(file);
        if (!dims) {
          showAlert({
            title: `Unable to read dimensions for ${label}. Please use a valid image file.`,
            variant: 'danger',
          });
          return;
        }

        const dimErr = validateImageDimensionsAgainstConstraints(
          dims.width,
          dims.height,
          variable.constraintValues,
          label,
        );
        if (dimErr) {
          showAlert({ title: dimErr, variant: 'danger' });
          return;
        }
      }

      const response = await mediaService.uploadMediaViaPresignedUrl(file, file.name);
      const raw = response.downloadUrl || response.signedUrl;
      const url = raw?.split(/\s/).join('') ?? '';
      if (!url) {
        showAlert({ title: 'Upload failed: empty URL returned', variant: 'danger' });
        return;
      }
      onChange(url);
      onBlur?.();
    } catch (error: unknown) {
      const message =
        (error as { data?: { message?: string }; message?: string })?.data?.message ||
        (error instanceof Error ? error.message : 'Failed to upload file. Please try again.');
      showAlert({ title: message, variant: 'danger' });
    } finally {
      setIsUploading(false);
    }
  };

  if (isImageOrVideoVariable(variable.type)) {
    const imageUploadHint =
      resolvedType === OffsiteTemplateCardVariableType.Image
        ? buildImageConstraintUploadHint(variable.constraintValues)
        : undefined;

    return (
      <Field label={hideLabel ? undefined : `${label}${requiredMark ? ' *' : ''}`} errorMessage={errorMessage}>
        <div onBlur={onBlur}>
          {value ? (
            <UnifiedCreativeAssetPreview
              url={value}
              assetType={resolvedType === OffsiteTemplateCardVariableType.Video ? 'video' : 'image'}
              onClear={
                disabled
                  ? undefined
                  : () => {
                      onChange('');
                      onBlur?.();
                    }
              }
            />
          ) : resolvedType === OffsiteTemplateCardVariableType.Image ? (
            <FilePickerDropzone
              uploadOnSelect={false}
              handleFileSelect={files => {
                void handleImageFileSelect(files);
              }}
              secondaryTitle={uploadHint ?? imageUploadHint}
              acceptTypes="image/*"
              multiple={false}
              disabled={disabled || isUploading}
              loading={isUploading}
              className={styles.creative_dropzone}
            />
          ) : (
            <FilePickerDropzone
              uploadOnSelect
              handleFileSelect={urls => {
                if (urls?.[0]) {
                  onChange(urls[0]);
                  onBlur?.();
                }
              }}
              secondaryTitle={uploadHint ?? 'Supports video formats'}
              acceptTypes="video/*"
              multiple={false}
              disabled={disabled}
              className={styles.creative_dropzone}
            />
          )}
        </div>
      </Field>
    );
  }

  const footerNote = maxLen != null && !errorMessage ? `${value.length}/${maxLen} character limit` : undefined;

  return (
    <Field
      label={hideLabel ? undefined : `${label}${requiredMark ? ' *' : ''}`}
      footerNote={footerNote}
      errorMessage={errorMessage}
    >
      <CarterInput
        value={value}
        disabled={disabled}
        placeholder={`Enter ${label}`}
        maxLength={maxLen}
        onFocus={onFocus}
        onBlur={onBlur}
        onChange={({ target }) => onChange(target.value)}
      />
    </Field>
  );
};

/**
 * Renders a list of `NativeCardVariableField`s for a set of template variables, synthesizing an empty
 * form variable when the template introduces a placeholder that isn't yet present in the formik card.
 */
const NativeCardVariablesList: React.FC<{
  variables: OffsiteTemplateCardVariable[];
  findVar: (name: string) => NativeCardConfigFormVariable | undefined;
  disabled: boolean;
  onChange: (placeholder: string, value: string) => void;
  onMcqOptionsChange?: (placeholder: string, options: string[]) => void;
  getVariableValueErrorMessage?: (placeholder: string) => string | undefined;
  shouldShowVariableValueError?: (placeholder: string) => boolean;
  onVariableValueBlur?: (placeholder: string) => void;
}> = ({
  variables,
  findVar,
  disabled,
  onChange,
  onMcqOptionsChange,
  getVariableValueErrorMessage,
  shouldShowVariableValueError,
  onVariableValueBlur,
}) => (
  <>
    {variables.map(v => {
      const stored = findVar(v.placeholder);
      const formVar = buildFormVariableFromTemplate(v, stored);
      const rawErr = getVariableValueErrorMessage?.(v.placeholder);
      const showErr = shouldShowVariableValueError?.(v.placeholder) ?? false;
      const errorMessage = showErr && rawErr ? rawErr : undefined;
      return (
        <NativeCardVariableField
          key={v.placeholder}
          variable={formVar}
          disabled={disabled}
          onChange={val => onChange(v.placeholder, val)}
          onMcqOptionsChange={onMcqOptionsChange ? options => onMcqOptionsChange(v.placeholder, options) : undefined}
          errorMessage={errorMessage}
          onFocus={onVariableValueBlur ? () => onVariableValueBlur(v.placeholder) : undefined}
          onBlur={onVariableValueBlur ? () => onVariableValueBlur(v.placeholder) : undefined}
        />
      );
    })}
  </>
);

interface GeneralCardPanelProps {
  cardVariables: OffsiteTemplateCardVariable[];
  card: NativeCardConfigFormCard;
  disabled: boolean;
  hideCreativeDimensionForDv360?: boolean;
  onVariableChange: (name: string, value: string) => void;
  onMcqOptionsChange?: (name: string, options: string[]) => void;
  getVariableValueErrorMessage?: (placeholder: string) => string | undefined;
  shouldShowVariableValueError?: (placeholder: string) => boolean;
  onVariableValueBlur?: (placeholder: string) => void;
}

export const GeneralCardPanel: React.FC<GeneralCardPanelProps> = ({
  cardVariables,
  card,
  disabled,
  hideCreativeDimensionForDv360 = false,
  onVariableChange,
  onMcqOptionsChange,
  getVariableValueErrorMessage,
  shouldShowVariableValueError,
  onVariableValueBlur,
}) => {
  const findVar = (name: string) => card.variables.find(v => v.name === name);
  const visibleVariables = useMemo(
    () => filterCardVariablesForDv360Display(cardVariables, hideCreativeDimensionForDv360),
    [cardVariables, hideCreativeDimensionForDv360],
  );
  return (
    <div className={styles.fields_grid}>
      <NativeCardVariablesList
        variables={visibleVariables}
        findVar={findVar}
        disabled={disabled}
        onChange={onVariableChange}
        onMcqOptionsChange={onMcqOptionsChange}
        getVariableValueErrorMessage={getVariableValueErrorMessage}
        shouldShowVariableValueError={shouldShowVariableValueError}
        onVariableValueBlur={onVariableValueBlur}
      />
    </div>
  );
};

interface LeadCardPanelProps {
  cardVariables: OffsiteTemplateCardVariable[];
  card: NativeCardConfigFormCard;
  disabled: boolean;
  hideCreativeDimensionForDv360?: boolean;
  iabLeadVariables?: ReadonlyArray<OffsiteVariable>;
  onVariableChange: (name: string, value: string) => void;
  onMcqOptionsChange?: (name: string, options: string[]) => void;
  getVariableValueErrorMessage?: (placeholder: string) => string | undefined;
  shouldShowVariableValueError?: (placeholder: string) => boolean;
  onVariableValueBlur?: (placeholder: string) => void;
}

/** Lead-generation card panel — groups fields by `leadFieldCategory` with section headings. */
export const LeadCardPanel: React.FC<LeadCardPanelProps> = ({
  cardVariables,
  card,
  disabled,
  hideCreativeDimensionForDv360 = false,
  iabLeadVariables = [],
  onVariableChange,
  onMcqOptionsChange,
  getVariableValueErrorMessage,
  shouldShowVariableValueError,
  onVariableValueBlur,
}) => {
  const visibleCardVariables = useMemo(
    () => filterCardVariablesForDv360Display(cardVariables, hideCreativeDimensionForDv360),
    [cardVariables, hideCreativeDimensionForDv360],
  );
  const grouped = useMemo(
    () => groupLeadVariablesByFieldCategory(visibleCardVariables, iabLeadVariables),
    [visibleCardVariables, iabLeadVariables],
  );

  const findVar = (name: string) => card.variables.find(v => v.name === name);

  const renderVariableList = (variables: OffsiteTemplateCardVariable[]) => (
    <NativeCardVariablesList
      variables={variables}
      findVar={findVar}
      disabled={disabled}
      onChange={onVariableChange}
      onMcqOptionsChange={onMcqOptionsChange}
      getVariableValueErrorMessage={getVariableValueErrorMessage}
      shouldShowVariableValueError={shouldShowVariableValueError}
      onVariableValueBlur={onVariableValueBlur}
    />
  );

  const sections = LEAD_FIELD_CATEGORY_OPTIONS.map(({ label, value: category }) => ({
    category,
    label,
    variables: grouped[category] ?? [],
  })).filter(section => section.variables.length > 0);

  const uncategorized = grouped.UNCATEGORIZED ?? [];

  return (
    <div className={styles.lead_panel}>
      {sections.map(section => {
        const isQuestions = section.category === LeadFieldCategory.Questions;

        return (
          <div
            key={section.category}
            className={styles.section}
            data-variant={isQuestions ? 'surface' : undefined}
            data-section-spacing={section.category === LeadFieldCategory.ThankYouScreen ? 'relaxed' : undefined}
          >
            <Typography variant="body-large-semibold" color={carterColors['text-800']}>
              {section.label}
            </Typography>
            {isQuestions ? (
              <div className={styles.questions_list}>
                {section.variables.map((v, index) => {
                  const stored = findVar(v.placeholder);
                  const formVar = buildFormVariableFromTemplate(v, stored);
                  const questionLabel = getLeadQuestionDisplayLabel(v);
                  const rawErr = getVariableValueErrorMessage?.(v.placeholder);
                  const showErr = shouldShowVariableValueError?.(v.placeholder) ?? false;
                  const errorMessage = showErr && rawErr ? rawErr : undefined;

                  return (
                    <div key={v.placeholder} className={styles.question_row}>
                      <div className={styles.question_row_header}>
                        <div className={styles.question_label_block}>
                          <span className={styles.question_index_chip}>
                            <Typography variant="caption-semibold" color={carterColors['brand-700']}>
                              {index + 1}
                            </Typography>
                          </span>
                          <Typography variant="body-medium" color={carterColors['text-900']} fontWeight="Semibold">
                            {questionLabel}
                          </Typography>
                        </div>
                        {formVar.isRequired ? (
                          <span className={styles.question_required_chip}>
                            <Typography variant="caption-semibold" color={carterColors['red-700']}>
                              Required
                            </Typography>
                          </span>
                        ) : null}
                      </div>
                      <div className={styles.question_field}>
                        <NativeCardVariableField
                          variable={formVar}
                          disabled={disabled}
                          hideLabel
                          onChange={val => onVariableChange(v.placeholder, val)}
                          onMcqOptionsChange={
                            onMcqOptionsChange ? options => onMcqOptionsChange(v.placeholder, options) : undefined
                          }
                          errorMessage={errorMessage}
                          onFocus={onVariableValueBlur ? () => onVariableValueBlur(v.placeholder) : undefined}
                          onBlur={onVariableValueBlur ? () => onVariableValueBlur(v.placeholder) : undefined}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={styles.fields_grid}>{renderVariableList(section.variables)}</div>
            )}
          </div>
        );
      })}

      {uncategorized.length ? (
        <div className={styles.section}>
          <Typography variant="body-large-semibold" color={carterColors['text-800']}>
            Other
          </Typography>
          <div className={styles.fields_grid}>{renderVariableList(uncategorized)}</div>
        </div>
      ) : null}
    </div>
  );
};
