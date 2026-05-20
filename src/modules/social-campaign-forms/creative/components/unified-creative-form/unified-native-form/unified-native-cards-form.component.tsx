import React from 'react';
import { CarterCheckbox, CarterInput, CarterRadioGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { LeadFieldCategory, OffsiteTemplateCardVariableType } from 'types';
import Field from '@/components/field/field.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import {
  resolveConstraintValueForInput,
  normalizeVariableType,
} from '@/modules/creatives/submodules/template/helper/native-template-validation.helper';
import {
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import type {
  NativeCardConfigFormCard,
  NativeCardConfigFormVariable,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import UnifiedCreativeAssetPreview from '../common/unified-creative-asset-preview/unified-creative-asset-preview.component';
import {
  isImageOrVideoVariable,
  type LeadFieldGroupedVariable,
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

function parseMaxLengthConstraint(constraintValues: NativeCardConfigFormVariable['constraintValues']): number | undefined {
  const raw = resolveConstraintValueForInput(constraintValues ?? undefined, 'maxLength');
  if (raw == null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.floor(n);
}

/** Per-tab completion flag for the tab indicator dot. */
export function isCardComplete(card: NativeCardConfigFormCard | undefined): boolean {
  if (!card) return false;
  return card.variables.some(v => {
    const trimmed = typeof v.value === 'string' ? v.value.trim() : v.value;
    return Boolean(trimmed);
  });
}

/** Renders an individual variable using the same input style as the rest of the unified form. */
const NativeCardVariableField: React.FC<{
  variable: NativeCardConfigFormVariable;
  disabled?: boolean;
  onChange: (value: string) => void;
  hideLabel?: boolean;
  uploadHint?: string;
  errorMessage?: string;
  onBlur?: () => void;
}> = ({ variable, disabled, onChange, hideLabel, uploadHint, errorMessage, onBlur }) => {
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
          onChange={({ target }) => onChange(target.value)}
          onBlur={onBlur}
        />
      </Field>
    );
  }

  if (isImageOrVideoVariable(variable.type)) {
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
          ) : (
            <FilePickerDropzone
              uploadOnSelect
              handleFileSelect={urls => {
                if (urls?.[0]) {
                  onChange(urls[0]);
                  onBlur?.();
                }
              }}
              secondaryTitle={uploadHint ?? 'Supports JPEG or PNG formats'}
              acceptTypes={resolvedType === OffsiteTemplateCardVariableType.Video ? 'video/*' : 'image/*'}
              multiple={false}
              disabled={disabled}
              className={styles.creative_dropzone}
            />
          )}
        </div>
      </Field>
    );
  }

  const footerNote =
    maxLen != null && !errorMessage ? `${value.length}/${maxLen} character limit` : undefined;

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
        onBlur={onBlur}
        onChange={({ target }) => onChange(target.value)}
      />
    </Field>
  );
};

/** Right side of a Question row — toggles `isRequired` for that variable on the card. */
const QuestionRequiredToggle: React.FC<{ checked: boolean; disabled?: boolean; onToggle: () => void }> = ({
  checked,
  disabled,
  onToggle,
}) => <CarterCheckbox checked={checked} disabled={disabled} onChange={onToggle} label="Required" />;

/**
 * Renders a list of `NativeCardVariableField`s for a set of template variables, synthesizing an empty
 * form variable when the template introduces a placeholder that isn't yet present in the formik card.
 * Shared by the Intro/Thank-You/Other sections of the lead panel and the general (non-lead) panel.
 */
const NativeCardVariablesList: React.FC<{
  variables: OffsiteTemplateCardVariable[];
  findVar: (name: string) => NativeCardConfigFormVariable | undefined;
  disabled: boolean;
  onChange: (placeholder: string, value: string) => void;
  getVariableValueErrorMessage?: (placeholder: string) => string | undefined;
  shouldShowVariableValueError?: (placeholder: string) => boolean;
  onVariableValueBlur?: (placeholder: string) => void;
}> = ({ variables, findVar, disabled, onChange, getVariableValueErrorMessage, shouldShowVariableValueError, onVariableValueBlur }) => (
  <>
    {variables.map(v => {
      const stored = findVar(v.placeholder);
      const formVar: NativeCardConfigFormVariable = stored
        ? {
            ...stored,
            constraintValues: stored.constraintValues ?? v.constraintValues ?? undefined,
          }
        : {
            name: v.placeholder,
            displayName: v.name,
            value: '',
            type: v.type,
            isRequired: v.isRequired,
            constraintValues: v.constraintValues ?? undefined,
          };
      const rawErr = getVariableValueErrorMessage?.(v.placeholder);
      const showErr = shouldShowVariableValueError?.(v.placeholder) ?? false;
      const errorMessage = showErr && rawErr ? rawErr : undefined;
      return (
        <NativeCardVariableField
          key={v.placeholder}
          variable={formVar}
          disabled={disabled}
          onChange={val => onChange(v.placeholder, val)}
          errorMessage={errorMessage}
          onBlur={onVariableValueBlur ? () => onVariableValueBlur(v.placeholder) : undefined}
        />
      );
    })}
  </>
);

interface LeadCardPanelProps {
  groups: Record<LeadFieldCategory | 'UNCATEGORIZED', LeadFieldGroupedVariable[]>;
  card: NativeCardConfigFormCard;
  disabled: boolean;
  onVariableChange: (name: string, value: string) => void;
  onVariableRequiredToggle: (name: string) => void;
  getVariableValueErrorMessage?: (placeholder: string) => string | undefined;
  shouldShowVariableValueError?: (placeholder: string) => boolean;
  onVariableValueBlur?: (placeholder: string) => void;
}

export const LeadCardPanel: React.FC<LeadCardPanelProps> = ({
  groups,
  card,
  disabled,
  onVariableChange,
  onVariableRequiredToggle,
  getVariableValueErrorMessage,
  shouldShowVariableValueError,
  onVariableValueBlur,
}) => {
  const findVar = (name: string) => card.variables.find(v => v.name === name);
  const intro = groups[LeadFieldCategory.IntroScreen] ?? [];
  const questions = groups[LeadFieldCategory.Questions] ?? [];
  const thankYou = groups[LeadFieldCategory.ThankYouScreen] ?? [];
  const privacy = groups[LeadFieldCategory.PrivacyPolicy] ?? [];
  const uncategorized = groups.UNCATEGORIZED ?? [];

  return (
    <>
      {intro.length > 0 && (
        <div className={styles.section} data-variant="surface">
          <div className={styles.section_title}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Intro - Screen
            </Typography>
          </div>
          <div className={styles.fields_grid}>
            <NativeCardVariablesList
              variables={intro}
              findVar={findVar}
              disabled={disabled}
              onChange={onVariableChange}
              getVariableValueErrorMessage={getVariableValueErrorMessage}
              shouldShowVariableValueError={shouldShowVariableValueError}
              onVariableValueBlur={onVariableValueBlur}
            />
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div className={styles.section} data-variant="surface">
          <div className={styles.section_title}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Questions
            </Typography>
          </div>
          <div className={styles.questions_list}>
            {questions.map((v, idx) => {
              const formVar = findVar(v.placeholder);
              const isRequired = formVar?.isRequired ?? v.isRequired ?? false;
              return (
                <div key={v.placeholder} className={styles.question_row}>
                  <div className={styles.question_label_block}>
                    <span className={styles.question_index_chip}>
                      <Typography variant="caption-semibold">{idx + 1}</Typography>
                    </span>
                    <Typography variant="body-medium" color={carterColors['text-900']}>
                      {v.name}
                    </Typography>
                  </div>
                  <QuestionRequiredToggle
                    checked={Boolean(isRequired)}
                    disabled={disabled}
                    onToggle={() => onVariableRequiredToggle(v.placeholder)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(thankYou.length > 0 || privacy.length > 0) && (
        <div className={styles.section} data-variant="surface">
          <div className={styles.section_title}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Thank you Screen
            </Typography>
          </div>
          <div className={styles.fields_grid}>
            <NativeCardVariablesList
              variables={[...privacy, ...thankYou]}
              findVar={findVar}
              disabled={disabled}
              onChange={onVariableChange}
              getVariableValueErrorMessage={getVariableValueErrorMessage}
              shouldShowVariableValueError={shouldShowVariableValueError}
              onVariableValueBlur={onVariableValueBlur}
            />
          </div>
        </div>
      )}

      {uncategorized.length > 0 && (
        <div className={styles.section}>
          <div className={styles.section_title}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Other Fields
            </Typography>
          </div>
          <div className={styles.fields_grid}>
            <NativeCardVariablesList
              variables={uncategorized}
              findVar={findVar}
              disabled={disabled}
              onChange={onVariableChange}
              getVariableValueErrorMessage={getVariableValueErrorMessage}
              shouldShowVariableValueError={shouldShowVariableValueError}
              onVariableValueBlur={onVariableValueBlur}
            />
          </div>
        </div>
      )}
    </>
  );
};

interface GeneralCardPanelProps {
  cardVariables: OffsiteTemplateCardVariable[];
  card: NativeCardConfigFormCard;
  disabled: boolean;
  onVariableChange: (name: string, value: string) => void;
  getVariableValueErrorMessage?: (placeholder: string) => string | undefined;
  shouldShowVariableValueError?: (placeholder: string) => boolean;
  onVariableValueBlur?: (placeholder: string) => void;
}

export const GeneralCardPanel: React.FC<GeneralCardPanelProps> = ({
  cardVariables,
  card,
  disabled,
  onVariableChange,
  getVariableValueErrorMessage,
  shouldShowVariableValueError,
  onVariableValueBlur,
}) => {
  const findVar = (name: string) => card.variables.find(v => v.name === name);
  return (
    <div className={styles.fields_grid}>
      <NativeCardVariablesList
        variables={cardVariables}
        findVar={findVar}
        disabled={disabled}
        onChange={onVariableChange}
        getVariableValueErrorMessage={getVariableValueErrorMessage}
        shouldShowVariableValueError={shouldShowVariableValueError}
        onVariableValueBlur={onVariableValueBlur}
      />
    </div>
  );
};
