import {
  Button,
  carterColors,
  CarterCheckbox,
  CarterInput,
  CarterSwitch,
  CarterTabs,
  CarterTabType,
  SearchInput,
  Typography,
} from 'shyftlabs-dsl';
import { Check, ChevronDown, ChevronUp, Info, Minus, X } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { OffsiteTemplateCardVariableType, OffsiteTemplateCardVariableTypeConstraintDefinitions } from 'types';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import {
  broadcastFeaturedRequiredToOtherGeneralTabs,
  broadcastFeaturedVariablesToOtherGeneralTabs,
} from '@/modules/social-campaign-forms/creative/utils/native-cards-template.util';
import {
  canAddNativeTemplateGeneralCard,
  MAX_NATIVE_TEMPLATE_GENERAL_CARDS,
} from '../constants/template-form.constants';
import type { TemplateAdMediaKind } from '../helper/offsite-template-placement.helper';
import {
  ConstraintValues,
  getAllowedConstraintsForVariable,
  getMainAssetVariableUiState,
  getSelectedIdsForNativeTab,
  isConstraintValueFilled,
  normalizeVariableType,
  resolveConstraintValueForInput,
  variableBelongsOnNativeTab,
} from '../helper/native-template-validation.helper';
import styles from '../styles/components/native-template-variable-configuration.module.scss';

export type TabKey = 'lead' | 'featured' | `card-${string}`;
export type CardTab = { key: TabKey; label: string };
type ConstraintDefinition = OffsiteTemplateCardVariableTypeConstraintDefinitions['allowedConstraints'][number];

export function newCardKey(): TabKey {
  const id =
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' && crypto.randomUUID()) ||
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `card-${id}`;
}

export function makeCardLabel(n: number): string {
  return `Card ${n}`;
}

/** Renumbers card tabs to Card 2, Card 3, … after Featured (Featured label unchanged). */
export function withSequentialCardLabels(cards: CardTab[]): CardTab[] {
  let n = 2;
  return cards.map(c => {
    if (c.key === 'featured') return c;
    const next = { ...c, label: makeCardLabel(n) };
    n += 1;
    return next;
  });
}

export type NativeVariableRow = {
  id: string;
  name: string;
  variable: string;
  assetType?: string | null;
  isRequired?: boolean | null;
  category?: string | null;
  leadFieldCategory?: string | null;
};

const TYPE_LABELS: Partial<Record<string, string>> = {
  [OffsiteTemplateCardVariableType.Text]: 'Text',
  [OffsiteTemplateCardVariableType.Url]: 'URL',
  [OffsiteTemplateCardVariableType.Image]: 'Image',
  [OffsiteTemplateCardVariableType.Boolean]: 'Boolean',
  [OffsiteTemplateCardVariableType.Video]: 'Video',
  [OffsiteTemplateCardVariableType.Number]: 'Number',
  [OffsiteTemplateCardVariableType.Mcq]: 'MCQ',
};

const CONSTRAINT_META: Record<string, { label: string; unit?: string }> = {
  maxLength: { label: 'Max Character limit' },
  maxFileSize: { label: 'Max file size', unit: 'MB' },
  maxFileSizeInMb: { label: 'Max file size', unit: 'MB' },
  imageWidth: { label: 'Width', unit: 'px' },
  imageHeight: { label: 'Height', unit: 'px' },
  width: { label: 'Width', unit: 'px' },
  height: { label: 'Height', unit: 'px' },
  duration: { label: 'Duration in Seconds', unit: 'sec' },
  durationSeconds: { label: 'Duration in Seconds', unit: 'sec' },
};

function buildConstraintDraftForDefinitions(cv: ConstraintValues, allowed: ConstraintDefinition[]): ConstraintValues {
  const next: ConstraintValues = {};
  for (const c of allowed) {
    const r = resolveConstraintValueForInput(cv, c.key);
    if (!isConstraintValueFilled(r)) continue;
    if (c.key === 'maxLength') {
      const n = typeof r === 'number' ? r : Number(String(r).trim());
      next[c.key] = Number.isFinite(n) ? n : String(r);
      continue;
    }
    const n = typeof r === 'number' ? r : Number(String(r).trim().replace(/,/g, '.'));
    next[c.key] = Number.isFinite(n) ? n : String(r);
  }
  return next;
}

function areConstraintDraftsEqual(a: ConstraintValues, b: ConstraintValues, allowed: ConstraintDefinition[]): boolean {
  return allowed.every(c => {
    const av = a[c.key];
    const bv = b[c.key];
    const aStr = av == null || av === '' ? '' : String(av);
    const bStr = bv == null || bv === '' ? '' : String(bv);
    return aStr === bStr;
  });
}

function buildConstraintSummary(assetType: string | null | undefined, cv: ConstraintValues): string | null {
  if (!cv || !Object.keys(cv).length) return null;
  const t = normalizeVariableType(assetType);
  if (!t) return null;
  if (t === OffsiteTemplateCardVariableType.Text || t === OffsiteTemplateCardVariableType.Url) {
    const ml = resolveConstraintValueForInput(cv, 'maxLength');
    if (isConstraintValueFilled(ml)) return `Max ${ml} characters`;
  }
  if (t === OffsiteTemplateCardVariableType.Image) {
    const parts: string[] = [];
    const mfs =
      resolveConstraintValueForInput(cv, 'maxFileSizeInMb') ?? resolveConstraintValueForInput(cv, 'maxFileSize');
    if (isConstraintValueFilled(mfs)) parts.push(`Max ${mfs} MB`);
    const iw = resolveConstraintValueForInput(cv, 'width') ?? resolveConstraintValueForInput(cv, 'imageWidth');
    const ih = resolveConstraintValueForInput(cv, 'height') ?? resolveConstraintValueForInput(cv, 'imageHeight');
    if (isConstraintValueFilled(iw) && isConstraintValueFilled(ih)) parts.push(`${iw}×${ih} px`);
    return parts.join(', ') || null;
  }
  if (t === OffsiteTemplateCardVariableType.Video) {
    const parts: string[] = [];
    const mfs =
      resolveConstraintValueForInput(cv, 'maxFileSizeInMb') ?? resolveConstraintValueForInput(cv, 'maxFileSize');
    if (isConstraintValueFilled(mfs)) parts.push(`Max ${mfs} MB`);
    const dur = resolveConstraintValueForInput(cv, 'durationSeconds');
    if (isConstraintValueFilled(dur)) parts.push(`up to ${dur}s`);
    const ih = resolveConstraintValueForInput(cv, 'height') ?? resolveConstraintValueForInput(cv, 'imageHeight');
    if (isConstraintValueFilled(ih)) parts.push(`${ih}p`);
    return parts.join(', ') || null;
  }
  return null;
}

function buildSubtitle(v: NativeVariableRow, constraintSummary: string | null): string {
  const parts: string[] = [];
  // if (v.leadFieldCategory) {
  //   const lcLabel: Record<string, string> = {
  //     INTRO_SCREEN: 'Intro Screen',
  //     QUESTIONS: 'Question',
  //     PRIVACY_POLICY: 'Privacy Policy',
  //     THANK_YOU_SCREEN: 'Thank you',
  //   };
  //   parts.push(lcLabel[v.leadFieldCategory] ?? v.leadFieldCategory);
  // }
  if (constraintSummary) parts.push(constraintSummary);
  return parts.join(' · ');
}

const VariableTypeBadge = ({ assetType }: { assetType?: string | null }) => {
  const key = normalizeVariableType(assetType);
  if (!key) return null;
  return (
    <span className={`${styles.type_badge} ${styles[`type_${key.toLowerCase()}`]}`}>{TYPE_LABELS[key] ?? key}</span>
  );
};

type NativeTemplateTabTitleProps = {
  label: React.ReactNode;
  tabKey: TabKey;
  closable?: boolean;
  hasError?: boolean;
  onCloseTab: (key: TabKey) => void;
};

const NativeTemplateTabTitle = ({ label, tabKey, closable, hasError, onCloseTab }: NativeTemplateTabTitleProps) => (
  <div className={styles.tab_title}>
    <Typography variant="body-medium" color={carterColors['text-900']}>
      {label}
    </Typography>
    <span
      className={styles.tab_status_dot}
      data-variant={hasError ? 'error' : 'success'}
      aria-label={hasError ? 'Missing variables' : 'Variables selected'}
    />
    {closable ? (
      <button
        type="button"
        className={styles.tab_close}
        onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          onCloseTab(tabKey);
        }}
        aria-label="Close tab"
      >
        <X size={14} color={carterColors['grey-900']} />
      </button>
    ) : null}
  </div>
);

type AvailableVariableRowProps = {
  variable: NativeVariableRow;
  isExpanded: boolean;
  isSelected: boolean;
  isSelectionDisabled?: boolean;
  allowedConstraints: ConstraintDefinition[];
  constraintValuesForRow: ConstraintValues;
  subtitle: string;
  isRequired: boolean;
  onToggleSelect: () => void;
  onRequiredChange: (checked: boolean) => void;
  onToggleExpand: () => void;
  onConstraintSave: (values: ConstraintValues) => void;
};

const AvailableVariableRow = ({
  variable: v,
  isExpanded,
  isSelected,
  isSelectionDisabled = false,
  allowedConstraints,
  constraintValuesForRow,
  subtitle,
  isRequired,
  onToggleSelect,
  onRequiredChange,
  onToggleExpand,
  onConstraintSave,
}: AvailableVariableRowProps) => {
  const [draftValues, setDraftValues] = useState<ConstraintValues>(() =>
    buildConstraintDraftForDefinitions(constraintValuesForRow, allowedConstraints),
  );

  const savedValues = useMemo(
    () => buildConstraintDraftForDefinitions(constraintValuesForRow, allowedConstraints),
    [constraintValuesForRow, allowedConstraints],
  );

  useEffect(() => {
    setDraftValues(savedValues);
  }, [savedValues]);

  const expandRowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    if (isExpanded && expandRowRef.current) {
      expandRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isExpanded]);

  const hasMissingConstraintValue = allowedConstraints.some(c => !isConstraintValueFilled(draftValues[c.key]));
  const isDirty = !areConstraintDraftsEqual(draftValues, savedValues, allowedConstraints);
  const canSave = isDirty && !hasMissingConstraintValue;

  const handleRowSelect = () => {
    if (isSelectionDisabled) return;
    onToggleSelect();
  };

  return (
    <Fragment>
      <tr className={styles.data_row} data-selected={isSelected} data-disabled={isSelectionDisabled}>
        <td className={styles.td_checkbox} onClick={e => e.stopPropagation()}>
          <CarterCheckbox
            id={`var-select-${v.id}`}
            checked={isSelected}
            disabled={isSelectionDisabled}
            onChange={handleRowSelect}
            aria-label={`Select ${v.name}`}
          />
        </td>
        <td className={styles.td_name}>
          <div
            className={styles.row_content}
            role={isSelectionDisabled ? undefined : 'button'}
            tabIndex={isSelectionDisabled ? undefined : 0}
            onClick={handleRowSelect}
            onKeyDown={e => e.key === 'Enter' && handleRowSelect()}
          >
            <div className={styles.row_main}>
              <div className={styles.row_name_line}>
                <Typography variant="body-medium" color={carterColors['text-900']}>
                  {v.name}
                </Typography>
                <span className={styles.var_chip}>{v.variable}</span>
              </div>
              {subtitle || v.assetType ? (
                <div className={styles.subtitle_container}>
                  {subtitle ? (
                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                      {subtitle}
                    </Typography>
                  ) : null}
                  <VariableTypeBadge assetType={v.assetType} />
                </div>
              ) : null}
            </div>
          </div>
        </td>
        <td className={styles.td_required} onClick={e => e.stopPropagation()}>
          <CarterSwitch
            id={`req-${v.id}`}
            variant="DANGER"
            checked={isRequired}
            size="small"
            onChange={({ target }) => onRequiredChange(target.checked)}
          />
        </td>
        <td className={styles.td_constraints} onClick={e => e.stopPropagation()}>
          {allowedConstraints.length > 0 ? (
            <button type="button" className={styles.edit_button} onClick={onToggleExpand}>
              Edit {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          ) : (
            <Typography variant="caption-regular" color={carterColors['text-500']} textAlign="center">
              —
            </Typography>
          )}
        </td>
      </tr>
      {isExpanded && allowedConstraints.length > 0 ? (
        <tr ref={expandRowRef} key={`${v.id}-expand`} className={styles.expand_row}>
          <td className={styles.td_expand} colSpan={4}>
            <div className={styles.row_expand}>
              {allowedConstraints.map(c => {
                const meta = CONSTRAINT_META[c.key];
                return (
                  <div key={c.key} className={styles.constraint_field}>
                    <Typography variant="caption-semibold" color={carterColors['text-700']}>
                      {meta?.label ?? c.key}
                    </Typography>
                    <CarterInput
                      type="number"
                      width={meta?.unit ? '108px' : '72px'}
                      hideSpinButtons
                      value={String(draftValues[c.key] ?? '')}
                      placeholder=""
                      iconProps={
                        meta?.unit
                          ? {
                              end: [
                                {
                                  icon: (
                                    <span
                                      className={styles.constraint_unit_adornment}
                                      style={{ color: carterColors['text-600'] }}
                                    >
                                      {meta.unit}
                                    </span>
                                  ),
                                },
                              ],
                            }
                          : undefined
                      }
                      min={0}
                      onChange={({ target }: ChangeEvent<HTMLInputElement>) => {
                        const raw = target.value;
                        const num = raw === '' ? '' : Math.max(0, Number(raw));
                        setDraftValues(prev => ({ ...prev, [c.key]: num }));
                      }}
                    />
                  </div>
                );
              })}
              <Button
                type="button"
                variant={canSave ? 'primary' : 'secondary'}
                size="small"
                icon={<Check size={14} />}
                className={`${styles.constraint_save_button}`}
                aria-label={`Save constraints for ${v.name}`}
                onClick={() => onConstraintSave(buildConstraintDraftForDefinitions(draftValues, allowedConstraints))}
              />
            </div>
          </td>
        </tr>
      ) : null}
    </Fragment>
  );
};

type VariablesAvailableColumnProps = {
  rows: NativeVariableRow[];
  expandedRows: Set<string>;
  selectedIdSet: Set<string>;
  templateAdMediaKind?: TemplateAdMediaKind | null;
  constraintDefinitions: OffsiteTemplateCardVariableTypeConstraintDefinitions[];
  constraintValues: Record<string, ConstraintValues>;
  requiredOverrides: Record<string, boolean>;
  onToggleVariable: (id: string) => void;
  onRequiredToggle: (id: string, checked: boolean) => void;
  onConstraintSave: (variableId: string, values: ConstraintValues) => void;
  onToggleExpanded: (id: string) => void;
};

const VariablesAvailableColumn = ({
  rows,
  expandedRows,
  selectedIdSet,
  templateAdMediaKind,
  constraintDefinitions,
  constraintValues,
  requiredOverrides,
  onToggleVariable,
  onRequiredToggle,
  onConstraintSave,
  onToggleExpanded,
}: VariablesAvailableColumnProps) => (
  <div className={styles.column}>
    <div className={styles.column_header_row}>
      <Typography variant="caption-semibold" color={carterColors['text-600']}>
        Available - {rows.length}
      </Typography>
    </div>

    <div className={styles.table_wrap}>
      <table className={styles.variables_table}>
        <colgroup>
          <col className={styles.col_checkbox} />
          <col className={styles.col_name} />
          {/* <col className={styles.col_type} /> */}
          <col className={styles.col_required} />
          <col className={styles.col_constraints} />
        </colgroup>
        <thead>
          <tr>
            <th className={styles.th_checkbox} scope="col" aria-hidden />
            <th className={styles.th_name} scope="col">
              <Typography variant="caption-semibold" color={carterColors['text-600']}>
                Variable name
              </Typography>
            </th>
            {/* <th className={styles.th_type} scope="col">
                <Typography variant="caption-semibold" color={carterColors['text-600']}>
                  Type
                </Typography>
              </th> */}
            <th className={styles.th_required} scope="col">
              <Typography variant="caption-semibold" color={carterColors['text-600']}>
                Required
              </Typography>
            </th>
            <th className={styles.th_constraints} scope="col">
              <Typography variant="caption-semibold" color={carterColors['text-600']}>
                Constraints
              </Typography>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(v => {
            const allowedConstraints = getAllowedConstraintsForVariable(v.assetType, constraintDefinitions);
            const cv = constraintValues[v.id] ?? {};
            const constraintSummary = buildConstraintSummary(v.assetType, cv);
            const subtitle = buildSubtitle(v, constraintSummary);
            const isRequired = requiredOverrides[v.id] ?? false;
            const mainAssetUiState = getMainAssetVariableUiState(v, templateAdMediaKind);
            const isSelectionDisabled = mainAssetUiState === 'disabled';

            return (
              <AvailableVariableRow
                key={v.id}
                variable={v}
                isExpanded={expandedRows.has(v.id)}
                isSelected={selectedIdSet.has(v.id)}
                isSelectionDisabled={isSelectionDisabled}
                allowedConstraints={allowedConstraints}
                constraintValuesForRow={cv}
                subtitle={subtitle}
                isRequired={isRequired}
                onToggleSelect={() => onToggleVariable(v.id)}
                onRequiredChange={checked => onRequiredToggle(v.id, checked)}
                onToggleExpand={() => onToggleExpanded(v.id)}
                onConstraintSave={values => onConstraintSave(v.id, values)}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);

type VariablesSelectedColumnProps = {
  selectedRows: NativeVariableRow[];
  requiredOverrides: Record<string, boolean>;
  onToggleVariable: (id: string) => void;
};

const VariablesSelectedColumn = ({
  selectedRows,
  requiredOverrides,
  onToggleVariable,
}: VariablesSelectedColumnProps) => (
  <div className={styles.column}>
    <div className={styles.column_header_row}>
      <Typography variant="caption-semibold" color={carterColors['text-600']}>
        Selected - {selectedRows.length}
      </Typography>
    </div>
    <div className={styles.selected_list}>
      {selectedRows.length ? (
        selectedRows.map(v => {
          const isRequired = requiredOverrides[v.id] ?? false;
          return (
            <div key={v.id} className={styles.selected_row}>
              <div className={styles.row_main}>
                <div className={styles.selected_name_line}>
                  <Typography variant="body-medium" color={carterColors['text-900']}>
                    {v.name}
                    {isRequired ? <span className={styles.required_star}> *</span> : null}
                  </Typography>
                </div>
                <div className={styles.selected_chips}>
                  <VariableTypeBadge assetType={v.assetType} />
                  <span className={styles.var_chip}>{v.variable}</span>
                </div>
              </div>
              <Button
                variant="danger"
                icon={<Minus size={14} color={carterColors['red-700']} />}
                size="small"
                onClick={() => onToggleVariable(v.id)}
                style={{ backgroundColor: carterColors['red-200'] }}
              />
            </div>
          );
        })
      ) : (
        <Typography
          variant="caption-regular"
          color={carterColors['text-600']}
          verticalPadding="8px"
          horizontalPadding="16px"
          textAlign="center"
        >
          Select variables from the left to add them here.
        </Typography>
      )}
    </div>
  </div>
);

type NativeVariablesTabPanelProps = {
  tabKey: TabKey;
  tabLabel: React.ReactNode;
  /** Total variables in this tab’s catalog (lead vs general), ignoring search. */
  totalCatalogCount: number;
  onSearch: (query: string) => void;
  /** Show the TTD carousel-incompatibility alert (Featured tab only). */
  showTtdCarouselWarning?: boolean;
  templateAdMediaKind?: TemplateAdMediaKind | null;
} & VariablesAvailableColumnProps &
  VariablesSelectedColumnProps;

const NativeVariablesTabPanel = ({
  tabKey,
  tabLabel,
  totalCatalogCount,
  onSearch,
  showTtdCarouselWarning,
  templateAdMediaKind,
  rows,
  selectedRows,
  expandedRows,
  selectedIdSet,
  constraintDefinitions,
  constraintValues,
  requiredOverrides,
  onToggleVariable,
  onRequiredToggle,
  onConstraintSave,
  onToggleExpanded,
}: NativeVariablesTabPanelProps) => {
  const panelTitle = tabKey === 'lead' ? 'Lead Form' : String(tabLabel);
  const selectedCount = selectedRows.length;
  const mandatorySelectedCount = selectedRows.filter(v => requiredOverrides[v.id] === true).length;

  return (
    <div className={styles.tab_panel_root}>
      <div className={styles.panel_header}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Variables for {panelTitle}
        </Typography>
        <Typography variant="caption-regular" color={carterColors['text-600']}>
          The full predefined variable list is shown below. Selections apply only to this tab.
        </Typography>
      </div>
      {tabKey === 'featured' && showTtdCarouselWarning ? (
        <WarningBar
          compact
          variant="info"
          leadingIcon={<Info size={16} color={carterColors['brand-500']} aria-hidden />}
          label={
            <>
              <strong>theTradeDesk DSP</strong> doesn&apos;t support carousel ads &mdash; only the variables from{' '}
              <strong>Featured</strong> will be used for this channel.
            </>
          }
        />
      ) : null}
      <div className={styles.search_block}>
        <div className={styles.search}>
          <SearchInput onSearch={onSearch} placeholder="Search" />
        </div>
        <div className={styles.selection_summary} role="status" aria-live="polite">
          <Typography variant="caption-bold" color={carterColors['text-900']}>
            {selectedCount} selected of {totalCatalogCount}
          </Typography>
          <span className={styles.selection_summary_sep}>·</span>
          <Typography variant="caption-regular" color={carterColors['red-700']} fontWeight="Semibold">
            {mandatorySelectedCount} mandatory
          </Typography>
        </div>
      </div>
      <div className={styles.panel_body}>
        <div className={styles.columns}>
          <VariablesAvailableColumn
            rows={rows}
            expandedRows={expandedRows}
            selectedIdSet={selectedIdSet}
            templateAdMediaKind={templateAdMediaKind}
            constraintDefinitions={constraintDefinitions}
            constraintValues={constraintValues}
            requiredOverrides={requiredOverrides}
            onToggleVariable={onToggleVariable}
            onRequiredToggle={onRequiredToggle}
            onConstraintSave={onConstraintSave}
            onToggleExpanded={onToggleExpanded}
          />
          <VariablesSelectedColumn
            selectedRows={selectedRows}
            requiredOverrides={requiredOverrides}
            onToggleVariable={onToggleVariable}
          />
        </div>
      </div>
    </div>
  );
};

export type NativeTemplateVariableConfigurationProps = {
  createLeadForm: boolean;
  iabVariables: NativeVariableRow[];
  constraintDefinitions?: OffsiteTemplateCardVariableTypeConstraintDefinitions[];
  constraintValues: Record<string, ConstraintValues>;
  requiredOverrides: Record<string, Record<string, boolean>>;
  activeTab: TabKey;
  selectedByTab: Record<string, string[]>;
  cards: CardTab[];
  emptyTabKeys?: Set<TabKey>;
  /** Resolved from channel ad types (Display → image_url, Video → video_url). */
  templateAdMediaKind?: TemplateAdMediaKind | null;
  onCardsChange: (next: CardTab[]) => void;
  onActiveTabChange: (key: TabKey) => void;
  onSelectedByTabChange: (next: Record<string, string[]>) => void;
  onConstraintValuesChange: (next: Record<string, ConstraintValues>) => void;
  onRequiredOverridesChange: (next: Record<string, Record<string, boolean>>) => void;
  /** True when the Trade Desk channel is among the selected channels (triggers Featured-tab carousel warning). */
  hasTtdChannel?: boolean;
};

const NativeTemplateVariableConfiguration = (props: NativeTemplateVariableConfigurationProps) => {
  const {
    createLeadForm,
    iabVariables,
    constraintDefinitions,
    constraintValues,
    requiredOverrides,
    activeTab,
    onActiveTabChange,
    selectedByTab,
    cards,
    emptyTabKeys,
    onCardsChange,
    onSelectedByTabChange,
    onConstraintValuesChange,
    onRequiredOverridesChange,
    hasTtdChannel,
    templateAdMediaKind,
  } = props;

  const [search, setSearch] = useState('');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const tabOrder = useMemo(() => {
    const base: Array<{ key: TabKey; label: React.ReactNode; closable?: boolean }> = [
      ...(createLeadForm ? [{ key: 'lead' as const, label: 'Lead Form' }] : []),
      ...cards.map(c => ({ key: c.key, label: c.label, closable: c.key !== 'featured' })),
    ];
    return base;
  }, [cards, createLeadForm]);

  useEffect(() => {
    if (!createLeadForm && activeTab === 'lead') onActiveTabChange('featured');
  }, [activeTab, createLeadForm, onActiveTabChange]);

  useEffect(() => {
    const keys = new Set(tabOrder.map(t => t.key));
    if (!keys.has(activeTab)) onActiveTabChange(createLeadForm ? 'lead' : 'featured');
  }, [activeTab, createLeadForm, onActiveTabChange, tabOrder]);

  /** GENERAL cards other than Featured — each keeps its own selection; Featured can broadcast to all. */
  const nonFeaturedCardKeys = useMemo(() => cards.map(c => c.key).filter(k => k !== 'featured'), [cards]);

  const variablesById = useMemo(() => new Map((iabVariables ?? []).map(v => [v.id, v])), [iabVariables]);
  const searchQuery = search.trim().toLowerCase();

  const constraintDefinitionsList = useMemo(() => constraintDefinitions ?? [], [constraintDefinitions]);
  const canAddCard = canAddNativeTemplateGeneralCard(cards);

  const handleAddCard = () => {
    if (!canAddCard) return;
    const key = newCardKey();
    const seed = [...(selectedByTab.featured ?? [])];
    const featuredRequired = { ...(requiredOverrides.featured ?? {}) };
    const updatedCards = withSequentialCardLabels([...cards, { key, label: '' }]);
    onCardsChange(updatedCards);
    onSelectedByTabChange({ ...selectedByTab, [key]: seed });
    onRequiredOverridesChange({ ...requiredOverrides, [key]: featuredRequired });
    onActiveTabChange(key);
  };

  const handleCloseCard = (key: TabKey) => {
    onCardsChange(withSequentialCardLabels(cards.filter(t => t.key !== key)));
    onSelectedByTabChange(
      (() => {
        const next = { ...selectedByTab };
        delete next[key];
        return next;
      })(),
    );
    onRequiredOverridesChange(
      (() => {
        const next = { ...requiredOverrides };
        delete next[key];
        return next;
      })(),
    );
    if (activeTab === key) onActiveTabChange(createLeadForm ? 'lead' : 'featured');
  };

  const handleToggle = (id: string) => {
    const variable = variablesById.get(id);
    if (variable && !variableBelongsOnNativeTab(activeTab, variable.category)) return;

    const mainAssetUiState = variable ? getMainAssetVariableUiState(variable, templateAdMediaKind) : null;
    if (mainAssetUiState === 'disabled') return;

    const tabSelectedIds =
      activeTab === 'lead'
        ? (selectedByTab.lead ?? [])
        : activeTab === 'featured'
          ? (selectedByTab.featured ?? [])
          : (selectedByTab[activeTab] ?? []);
    if (mainAssetUiState === 'locked' && tabSelectedIds.includes(id)) return;

    if (activeTab === 'lead') {
      const curr = selectedByTab[activeTab] ?? [];
      const exists = curr.includes(id);
      const next = exists ? curr.filter(x => x !== id) : [...curr, id];
      onSelectedByTabChange({ ...selectedByTab, [activeTab]: Array.from(new Set(next)) });
      return;
    }

    if (activeTab === 'featured') {
      const curr = selectedByTab.featured ?? [];
      const exists = curr.includes(id);
      const nextIds = Array.from(new Set(exists ? curr.filter(x => x !== id) : [...curr, id]));
      onSelectedByTabChange(broadcastFeaturedVariablesToOtherGeneralTabs(selectedByTab, nonFeaturedCardKeys, nextIds));
      return;
    }
    const curr = selectedByTab[activeTab] ?? [];
    const exists = curr.includes(id);
    const nextIds = Array.from(new Set(exists ? curr.filter(x => x !== id) : [...curr, id]));
    onSelectedByTabChange({ ...selectedByTab, [activeTab]: nextIds });
  };

  const handleRequiredToggle = (tabKey: TabKey, id: string, checked: boolean) => {
    const nextTabRequired = { ...(requiredOverrides[tabKey] ?? {}), [id]: checked };
    if (tabKey === 'featured') {
      onRequiredOverridesChange(
        broadcastFeaturedRequiredToOtherGeneralTabs(requiredOverrides, nonFeaturedCardKeys, nextTabRequired),
      );
      return;
    }
    onRequiredOverridesChange({
      ...requiredOverrides,
      [tabKey]: nextTabRequired,
    });
  };

  const handleConstraintSave = (variableId: string, values: ConstraintValues) => {
    onConstraintValuesChange({ ...constraintValues, [variableId]: values });
  };

  const toggleExpanded = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const tabs = useMemo((): CarterTabType[] => {
    return tabOrder.map(t => {
      const catalogForTab = (iabVariables ?? []).filter(v => variableBelongsOnNativeTab(t.key, v.category));
      const totalCatalogCount = catalogForTab.length;

      const tabSelectedIds = getSelectedIdsForNativeTab(t.key, selectedByTab);
      const selectedRowsForTab = Array.from(new Set(tabSelectedIds))
        .map(id => variablesById.get(id))
        .filter((v): v is NativeVariableRow => v != null && variableBelongsOnNativeTab(t.key, v.category));

      const rowsForTab = searchQuery
        ? catalogForTab.filter(v => `${v.name ?? ''} ${v.variable ?? ''}`.toLowerCase().includes(searchQuery))
        : catalogForTab;

      return {
        tabKey: t.key,
        title: (
          <NativeTemplateTabTitle
            label={t.label}
            tabKey={t.key}
            closable={t.closable}
            hasError={emptyTabKeys?.has(t.key) ?? false}
            onCloseTab={handleCloseCard}
          />
        ),
        // Stable component reference so CarterTabs does not remount the panel when this
        // memo's output is recreated (e.g. after search debounce). Remounting cleared SearchInput.
        component: NativeVariablesTabPanel,
        additionalData: {
          tabKey: t.key,
          tabLabel: t.label,
          totalCatalogCount,
          rows: rowsForTab,
          selectedRows: selectedRowsForTab,
          expandedRows,
          selectedIdSet: new Set(selectedRowsForTab.map(v => v.id)),
          constraintDefinitions: constraintDefinitionsList,
          constraintValues,
          requiredOverrides: requiredOverrides[t.key] ?? {},
          onSearch: setSearch,
          showTtdCarouselWarning: t.key === 'featured' && Boolean(hasTtdChannel),
          templateAdMediaKind,
          onToggleVariable: handleToggle,
          onRequiredToggle: (id: string, checked: boolean) => handleRequiredToggle(t.key, id, checked),
          onConstraintSave: handleConstraintSave,
          onToggleExpanded: toggleExpanded,
        },
        'data-testid': `native-template-tab-${t.key}`,
      };
    });
  }, [
    activeTab,
    constraintDefinitionsList,
    constraintValues,
    emptyTabKeys,
    expandedRows,
    iabVariables,
    nonFeaturedCardKeys,
    requiredOverrides,
    searchQuery,
    hasTtdChannel,
    templateAdMediaKind,
    selectedByTab,
    tabOrder,
    variablesById,
  ]);

  return (
    <div className={styles.container}>
      <div className={styles.tabs_row}>
        <div className={styles.tabs}>
          <CarterTabs
            className={styles.carter_tabs_add_card}
            noPadding
            variant="pill"
            tabs={tabs}
            activeTab={activeTab.toLowerCase()}
            onChange={v => onActiveTabChange(v.toLowerCase() as TabKey)}
            ActionComponent={(_activeTab: unknown) => (
              <button
                type="button"
                className={styles.add_card_button}
                onClick={handleAddCard}
                disabled={!canAddCard}
                title={
                  canAddCard
                    ? undefined
                    : `Maximum ${MAX_NATIVE_TEMPLATE_GENERAL_CARDS} cards allowed (including Featured). Lead Form is not counted.`
                }
              >
                + Add Card
              </button>
            )}
          />
        </div>
      </div>
    </div>
  );
};

export default NativeTemplateVariableConfiguration;
