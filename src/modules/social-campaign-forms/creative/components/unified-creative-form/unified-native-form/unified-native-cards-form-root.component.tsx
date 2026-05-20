import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getIn, useFormikContext } from 'formik';
import { CarterAccordion, CarterSelect, CarterTabs, CarterTabType, Typography, carterColors } from 'shyftlabs-dsl';
import { Info } from 'lucide-react';
import useSWR from 'swr';
import { IabVariableCategory, OffsiteVariable } from 'types';
import Field from '@/components/field/field.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { type UnifiedDisplayChannelGroup } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import {
  useOffsiteNativeTemplates,
  useOffsiteTemplateById,
} from '@/modules/social-campaign-forms/creative/hooks/use-offsite-native-templates.hook';
import {
  getDspChannelCodesFromAdItem,
  getPlacementIdsFromChannelGroups,
} from '@/modules/social-campaign-forms/creative/utils/native-offsite-template.util';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import type {
  NativeCardConfigFormCard,
  NativeCardConfigFormVariable,
  UnifiedCreativeFormInput,
  UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  buildCardTabDescriptors,
  groupLeadVariablesByFieldCategory,
  parseOffsiteTemplateCards,
  parseOffsiteTemplateChannelConfiguration,
  type NativeCardTabDescriptor,
  type OffsiteTemplateCard,
  type OffsiteTemplateCardVariable,
} from '../../../utils/native-cards-template.util';
import {
  EmptyTabPanel,
  GeneralCardPanel,
  LeadCardPanel,
  buildLinkedPlacements,
  isCardComplete,
  type UnifiedNativeCardsFormProps,
} from './unified-native-cards-form.component';
import styles from './unified-native-cards-form.module.scss';

const offsiteService = new OffsiteNativeCreativeService();

/** DSPs that do not support carousel / multi-card native; only Featured is used on those channels. */
function normalizedDspChannelToken(channelCode: string | undefined | null): string {
  return String(channelCode ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Matches The Trade Desk across payload variants: `ChannelCode.TradeDesk` is `TRADE_DESK` → `tradedesk`,
 * while some paths still use `THE_TRADE_DESK`, `TTD`, etc.
 */
function isCarouselIncompatibleTradeDeskLike(channelCode: string | undefined | null): boolean {
  const t = normalizedDspChannelToken(channelCode);
  if (!t) return false;
  return t === 'ttd' || t === 'tradedesk' || t === 'thetradedesk';
}

/**
 * True when at least one **template-linked** placement (same ids as the chips above) maps to a
 * carousel-incompatible DSP (e.g. Trade Desk). We intentionally do not scan all `channelGroups` on
 * the ad item — otherwise TTD on the plan but absent from this template’s `channelConfiguration`
 * would still show the banner next to unrelated linked placements.
 */
function hasIncompatibleCarouselAmongLinkedPlacements(
  linked: Array<{ placementId: string }>,
  groups: UnifiedDisplayChannelGroup[],
): boolean {
  const linkedIds = new Set(linked.map(p => String(p.placementId ?? '').trim()).filter(Boolean));
  if (linkedIds.size === 0) return false;
  return groups.some(g => {
    if (!isCarouselIncompatibleTradeDeskLike(g.channelCode)) return false;
    return (g.placements ?? []).some(p => {
      const id = String(p?.placementId ?? '').trim();
      return Boolean(id) && linkedIds.has(id);
    });
  });
}

const UnifiedNativeCardsForm: React.FC<UnifiedNativeCardsFormProps> = ({ channelGroups }) => {
  const { values, setFieldValue, errors, touched, submitCount, setFieldTouched } =
    useFormikContext<UnifiedCreativeFormInput>();
  const { isViewMode } = useCreativeFormContext();
  const { adItem } = useAdItemDetails();

  const templateId = values.nativeCardsConfig?.templateId?.trim() ?? '';
  const cardsByKey = values.nativeCardsConfig?.cardsByKey ?? {};

  const templateFilters = useMemo(() => {
    const channels = getDspChannelCodesFromAdItem(adItem ?? undefined);
    const placementIds = getPlacementIdsFromChannelGroups(channelGroups);
    return {
      channels: channels.length > 0 ? channels : undefined,
      enabled: true as const,
      placementIds: placementIds.length > 0 ? placementIds : undefined,
    };
  }, [adItem, channelGroups]);

  const { templates, isLoadingTemplates } = useOffsiteNativeTemplates({
    filters: templateFilters,
    enabled: true,
  });

  const { selectedTemplate, isLoadingTemplate } = useOffsiteTemplateById(templateId || undefined, true);

  const templateSelectOptions = useMemo(() => {
    const base = templates.filter(Boolean).map(t => ({ label: t!.templateName, value: String(t!.id) }));
    const id = templateId.trim();
    if (!id) return base;
    const valueSet = new Set(base.map(o => o.value));
    if (valueSet.has(id)) return base;
    const sel = selectedTemplate as { id?: string; templateName?: string } | null | undefined;
    if (sel && String(sel.id) === id) {
      return [...base, { label: sel.templateName?.trim() || `Template ${id}`, value: id }];
    }
    return [...base, { label: `Template ${id}`, value: id }];
  }, [templates, templateId, selectedTemplate]);

  const templateCards: OffsiteTemplateCard[] = useMemo(
    () => parseOffsiteTemplateCards((selectedTemplate as unknown as { cards?: unknown })?.cards),
    [selectedTemplate],
  );
  const tabs: NativeCardTabDescriptor[] = useMemo(() => buildCardTabDescriptors(templateCards), [templateCards]);
  const [activeTabKey, setActiveTabKey] = useState<string>('');

  useEffect(() => {
    if (tabs.length === 0) {
      setActiveTabKey('');
      return;
    }
    if (!tabs.some(t => t.key === activeTabKey)) setActiveTabKey(tabs[0].key);
  }, [tabs, activeTabKey]);

  // Lead-form IAB variables (used to group by `leadFieldCategory` for the LEAD tab). Skipped when no LEAD tab exists.
  const hasLeadTab = useMemo(() => tabs.some(t => t.isLead), [tabs]);
  const { data: iabLeadVariables } = useSWR(
    hasLeadTab ? ['iab-variables-lead-for-creative-form'] : null,
    () => offsiteService.getOffsiteVariables({ category: IabVariableCategory.Lead }),
    { revalidateOnFocus: false },
  );

  /**
   * Keep `nativeCardsConfig.cardsByKey` in sync with the selected template.
   * Adds new placeholder rows when a card is encountered for the first time; preserves user-entered values.
   */
  useEffect(() => {
    if (!templateId || tabs.length === 0) return;
    const next: Record<string, NativeCardConfigFormCard> = { ...cardsByKey };
    let dirty = false;
    for (const tab of tabs) {
      const card = templateCards[tab.cardIndex];
      if (!card) continue;
      const existing = next[tab.key];
      const variablesByName = new Map((existing?.variables ?? []).map(v => [v.name, v]));
      const merged: NativeCardConfigFormVariable[] = card.variables.map(cv => {
        const prev = variablesByName.get(cv.placeholder);
        return {
          name: cv.placeholder,
          displayName: cv.name,
          value: prev?.value ?? '',
          type: cv.type ?? prev?.type ?? null,
          isRequired: prev?.isRequired ?? cv.isRequired ?? false,
          constraintValues: cv.constraintValues ?? prev?.constraintValues ?? undefined,
        };
      });
      const cardEntry: NativeCardConfigFormCard = {
        templateType: tab.formType,
        variables: merged,
      };
      if (!existing || JSON.stringify(existing) !== JSON.stringify(cardEntry)) {
        next[tab.key] = cardEntry;
        dirty = true;
      }
    }
    // Drop card entries that no longer belong to the template's tabs.
    for (const k of Object.keys(next)) {
      if (!tabs.some(t => t.key === k)) {
        delete next[k];
        dirty = true;
      }
    }
    if (dirty) {
      setFieldValue('nativeCardsConfig', { templateId, cardsByKey: next });
    }
  }, [templateId, templateCards, tabs]);

  const handleTemplateChange = (id: string) => {
    setFieldValue('nativeCardsConfig', { templateId: id, cardsByKey: {} });
  };

  const handleVariableChange = (tabKey: string, varName: string, val: string) => {
    const card = cardsByKey[tabKey];
    if (!card) return;
    const variables = card.variables.map(v => (v.name === varName ? { ...v, value: val } : v));
    setFieldValue('nativeCardsConfig', {
      templateId,
      cardsByKey: { ...cardsByKey, [tabKey]: { ...card, variables } },
    });
  };

  const handleVariableRequiredToggle = (tabKey: string, varName: string) => {
    const card = cardsByKey[tabKey];
    if (!card) return;
    const variables = card.variables.map(v => (v.name === varName ? { ...v, isRequired: !Boolean(v.isRequired) } : v));
    setFieldValue('nativeCardsConfig', {
      templateId,
      cardsByKey: { ...cardsByKey, [tabKey]: { ...card, variables } },
    });
  };

  const getVariableValueErrorMessage = useCallback(
    (tabKey: string, placeholder: string) => {
      const fc = cardsByKey[tabKey];
      if (!fc?.variables) return undefined;
      const idx = fc.variables.findIndex(v => v.name === placeholder);
      if (idx < 0) return undefined;
      const path = `nativeCardsConfig.cardsByKey.${tabKey}.variables.${idx}.value`;
      const err = getIn(errors, path);
      if (typeof err === 'string') return err;
      if (err != null && typeof err !== 'object') return String(err);
      return undefined;
    },
    [cardsByKey, errors],
  );

  const shouldShowVariableValueError = useCallback(
    (tabKey: string, placeholder: string) => {
      const msg = getVariableValueErrorMessage(tabKey, placeholder);
      if (!msg) return false;
      const fc = cardsByKey[tabKey];
      const idx = fc?.variables?.findIndex(v => v.name === placeholder) ?? -1;
      if (idx < 0) return false;
      const path = `nativeCardsConfig.cardsByKey.${tabKey}.variables.${idx}.value`;
      return Boolean(getIn(touched, path)) || submitCount > 0;
    },
    [cardsByKey, getVariableValueErrorMessage, touched, submitCount],
  );

  const touchVariableValue = useCallback(
    (tabKey: string, placeholder: string) => {
      const fc = cardsByKey[tabKey];
      const idx = fc?.variables?.findIndex(v => v.name === placeholder) ?? -1;
      if (idx < 0) return;
      void setFieldTouched(`nativeCardsConfig.cardsByKey.${tabKey}.variables.${idx}.value`, true, false);
    },
    [cardsByKey, setFieldTouched],
  );

  const templateChannelConfig = useMemo(
    () =>
      parseOffsiteTemplateChannelConfiguration(
        (selectedTemplate as unknown as { channelConfiguration?: unknown })?.channelConfiguration,
      ),
    [selectedTemplate],
  );
  const linkedPlacements = useMemo(
    () => buildLinkedPlacements(templateChannelConfig, channelGroups),
    [templateChannelConfig, channelGroups],
  );

  /**
   * Auto-check the placements declared by the selected template's `channelConfiguration` in the
   * shared `placementAssets` formik state — so the "Linked Placements" chips visually align with
   * the checkboxes in the "Manage Placements" section. Runs once per template selection (tracked
   * by ref) so subsequent manual unchecks by the user are preserved.
   */
  const autoCheckedTemplateIdRef = useRef<string | null>(null);
  const placementAssetsRef = useRef(values.placementAssets);
  useEffect(() => {
    placementAssetsRef.current = values.placementAssets;
  }, [values.placementAssets]);

  useEffect(() => {
    if (!templateId) {
      autoCheckedTemplateIdRef.current = null;
      return;
    }
    if (templateChannelConfig.length === 0) return;
    if (autoCheckedTemplateIdRef.current === templateId) return;

    type PlacementMeta = { aspectRatio?: string };
    const placementMetaById = new Map<string, PlacementMeta>();
    for (const group of channelGroups) {
      for (const p of group?.placements ?? []) {
        const pid = String(p?.placementId ?? '').trim();
        if (!pid) continue;
        placementMetaById.set(pid, { aspectRatio: p.aspectRatios?.[0] ?? p.aspectRatio });
      }
    }

    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(placementAssetsRef.current)
      ? [...placementAssetsRef.current]
      : [];
    let mutated = false;
    for (const entry of templateChannelConfig) {
      const pid = String(entry?.placementId ?? '').trim();
      if (!pid) continue;
      const meta = placementMetaById.get(pid);
      if (!meta) continue;
      const idx = current.findIndex(a => String(a.placementId) === pid);
      if (idx >= 0) {
        if (current[idx].isPlacementChecked !== true) {
          current[idx] = { ...current[idx], placementId: pid, isPlacementChecked: true };
          mutated = true;
        }
      } else {
        current.push({
          placementId: pid,
          isPlacementChecked: true,
          ...(meta.aspectRatio ? { aspectRatio: meta.aspectRatio } : {}),
        });
        mutated = true;
      }
    }

    autoCheckedTemplateIdRef.current = templateId;
    if (mutated) setFieldValue('placementAssets', current);
  }, [templateId, templateChannelConfig, channelGroups, setFieldValue]);

  /** Field-count subtitle shown next to the panel title (e.g. "4 fields"). */
  const renderTabSubtitle = (tab: NativeCardTabDescriptor) => {
    const card = templateCards[tab.cardIndex];
    const count = card?.variables.length ?? 0;
    return (
      <Typography variant="caption-regular" color={carterColors['text-600']}>
        {count === 0 ? '' : `• ${count} ${count === 1 ? 'field' : 'fields'}`}
      </Typography>
    );
  };

  /**
   * Carter tab strip definitions — title + dot indicator only.
   * The panel body is rendered separately (see `renderActivePanel` below) so that the controlled
   * inputs inside it aren't unmounted on every formik `setFieldValue` (which would lose focus
   * mid-typing).
   */
  const carterTabs = useMemo<CarterTabType[]>(() => {
    return tabs.map(tab => {
      const formCard = cardsByKey[tab.key];
      const complete = isCardComplete(formCard);
      return {
        tabKey: tab.key,
        title: (
          <div className={styles.tab_dot_row}>
            <span className={styles.tab_dot} data-complete={complete ? 'true' : 'false'} aria-hidden />
            <Typography variant="body-medium" color={carterColors['text-900']}>
              {tab.label}
            </Typography>
          </div>
        ),
        component: EmptyTabPanel,
        'data-testid': `native-cards-tab-${tab.key}`,
      };
    });
  }, [tabs, cardsByKey]);

  const resolvedActiveTabKey = activeTabKey || tabs[0]?.key;
  const activeTab = useMemo(() => tabs.find(t => t.key === resolvedActiveTabKey), [tabs, resolvedActiveTabKey]);

  const renderActivePanel = () => {
    if (!activeTab) return null;
    const card = templateCards[activeTab.cardIndex];
    const formCard = cardsByKey[activeTab.key];
    const variables: OffsiteTemplateCardVariable[] = card?.variables ?? [];
    const isDisabled = Boolean(isViewMode);
    return (
      <div className={styles.tab_panel}>
        <div className={styles.tab_panel_header}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {activeTab.label}
          </Typography>
          {renderTabSubtitle(activeTab)}
        </div>
        {activeTab.isLead ? (
          <LeadCardPanel
            groups={groupLeadVariablesByFieldCategory(
              variables,
              (iabLeadVariables ?? []).filter((v): v is OffsiteVariable => v != null) as OffsiteVariable[],
            )}
            card={formCard ?? { templateType: activeTab.formType, variables: [] }}
            disabled={isDisabled}
            onVariableChange={(name, val) => handleVariableChange(activeTab.key, name, val)}
            onVariableRequiredToggle={name => handleVariableRequiredToggle(activeTab.key, name)}
            getVariableValueErrorMessage={ph => getVariableValueErrorMessage(activeTab.key, ph)}
            shouldShowVariableValueError={ph => shouldShowVariableValueError(activeTab.key, ph)}
            onVariableValueBlur={ph => touchVariableValue(activeTab.key, ph)}
          />
        ) : (
          <GeneralCardPanel
            cardVariables={variables}
            card={formCard ?? { templateType: activeTab.formType, variables: [] }}
            disabled={isDisabled}
            onVariableChange={(name, val) => handleVariableChange(activeTab.key, name, val)}
            getVariableValueErrorMessage={ph => getVariableValueErrorMessage(activeTab.key, ph)}
            shouldShowVariableValueError={ph => shouldShowVariableValueError(activeTab.key, ph)}
            onVariableValueBlur={ph => touchVariableValue(activeTab.key, ph)}
          />
        )}
      </div>
    );
  };

  return (
    <div className={styles.cards_form}>
      <div className={styles.toolbar}>
        <div className={styles.toolbar_row}>
          <Field label="Templates">
            <CarterSelect
              options={templateSelectOptions}
              value={templateId}
              onChange={e => handleTemplateChange(String(e?.target?.value ?? ''))}
              placeholder={isLoadingTemplates ? 'Loading templates…' : 'Select a template'}
              disabled={isViewMode || isLoadingTemplates}
            />
          </Field>
        </div>
      </div>

      {linkedPlacements.length > 0 && (
        <div className={styles.linked_placements}>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            Linked Placements
          </Typography>
          <div className={styles.chip_row}>
            {linkedPlacements.map(p => (
              <div key={p.placementId} className={styles.placement_chip}>
                {p.logoUrl ? <img src={p.logoUrl} alt="" /> : null}
                <Typography variant="caption-medium" color={carterColors['text-800']}>
                  {p.label}
                </Typography>
              </div>
            ))}
          </div>

          {/*
           * Carousel caveat for Trade Desk only when a **linked** placement id actually maps to that
           * channel in `channelGroups` (see `hasIncompatibleCarouselAmongLinkedPlacements`).
           */}
          {hasIncompatibleCarouselAmongLinkedPlacements(linkedPlacements, channelGroups) && (
            <WarningBar
              compact
              leadingIcon={<Info size={16} color={carterColors['yellow-700']} aria-hidden />}
              containerClass={styles.dsp_warning}
              label={
                <>
                  <strong>theTradeDesk DSP</strong> doesn&apos;t support carousel ads — only the variables from{' '}
                  <strong>Featured</strong> will be used for this channel.
                </>
              }
            />
          )}
        </div>
      )}

      {templateId ? (
        isLoadingTemplate && tabs.length === 0 ? (
          <div className={styles.empty_state}>
            <Typography variant="body-regular" color="textSecondary">
              Loading template…
            </Typography>
          </div>
        ) : tabs.length > 0 ? (
          <div className={styles.cards_tabs_shell}>
            {/* `className` on CarterTabs = TabsContainer root so `> :last-child` hides DSL TabPanel, not the whole tabs UI */}
            <CarterTabs
              className={styles.tabs_container}
              noPadding
              variant="pill"
              tabs={carterTabs}
              activeTab={resolvedActiveTabKey}
              onChange={v => setActiveTabKey(String(v))}
            />
            {renderActivePanel()}
          </div>
        ) : (
          <div className={styles.empty_state}>
            <Typography variant="body-regular" color="textSecondary">
              This template doesn&apos;t define any cards yet.
            </Typography>
          </div>
        )
      ) : (
        <div className={styles.empty_state}>
          <CarterAccordion
            variant="secondary"
            backgroundColor={carterColors['grey-200']}
            defaultOpen
            title={
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Get started
              </Typography>
            }
          >
            <Typography variant="body-regular" color="textSecondary">
              Select a template above to configure creative cards.
            </Typography>
          </CarterAccordion>
        </div>
      )}
    </div>
  );
};

export default UnifiedNativeCardsForm;
