import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getIn, useFormikContext } from 'formik';
import useSWR from 'swr';
import { CarterAccordion, CarterSelect, CarterTabs, CarterTabType, Typography, carterColors } from 'shyftlabs-dsl';
import { Info } from 'lucide-react';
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
  isMainAssetImageVariable,
  isMainAssetVideoVariable,
} from '@/modules/creatives/submodules/template/helper/native-template-validation.helper';
import {
  applyCreativeDimensionToCardVariables,
  cardHasCreativeDimensionVariable,
  findMainAssetInCardVariables,
  getDv360ChannelCodesFromGroups,
  isCreativeDimensionPlaceholder,
  resolveCreativeDimensionFromCardVariables,
  targetsDv360,
} from '@/modules/social-campaign-forms/creative/utils/dv360-native-creative.util';
import {
  getDspChannelCodesFromAdItem,
  getPlacementIdsFromChannelGroups,
} from '@/modules/social-campaign-forms/creative/utils/native-offsite-template.util';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import type {
  NativeCardConfigFormCard,
  NativeCardConfigFormVariable,
  UnifiedCreativeFormInput,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  buildCardTabDescriptors,
  parseOffsiteTemplateCards,
  parseOffsiteTemplateChannelConfiguration,
  serializeEditableMcqOptionsValue,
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

const offsiteNativeCreativeService = new OffsiteNativeCreativeService();

const UnifiedNativeCardsForm: React.FC<UnifiedNativeCardsFormProps> = ({ channelGroups }) => {
  const { values, setFieldValue, errors, touched, setFieldTouched, submitCount } =
    useFormikContext<UnifiedCreativeFormInput>();
  const { isViewMode } = useCreativeFormContext();
  const { adItem } = useAdItemDetails();

  const templateId = values.nativeCardsConfig?.templateId?.trim() ?? '';
  const cardsByKey = values.nativeCardsConfig?.cardsByKey ?? {};

  const [templateSearch, setTemplateSearch] = useState('');

  const templateFilters = useMemo(() => {
    const channels = getDspChannelCodesFromAdItem(adItem ?? undefined);
    const placementIds = getPlacementIdsFromChannelGroups(channelGroups);
    const search = templateSearch.trim();
    return {
      channels: channels.length > 0 ? channels : undefined,
      enabled: true as const,
      placementIds: placementIds.length > 0 ? placementIds : undefined,
      search: search || undefined,
    };
  }, [adItem, channelGroups, templateSearch]);

  const { templates, isLoadingTemplates, hasMore, loadMore } = useOffsiteNativeTemplates({
    filters: templateFilters,
    enabled: true,
  });

  const handleTemplateSearch = useCallback((search?: string) => {
    setTemplateSearch(search?.trim() ?? '');
  }, []);

  const { selectedTemplate, isLoadingTemplate } = useOffsiteTemplateById(templateId || undefined, true);

  const { data: iabLeadVariables } = useSWR(
    templateId ? 'offsite-iab-variables:LEAD:creative-form' : null,
    () => offsiteNativeCreativeService.getOffsiteVariables({ category: IabVariableCategory.Lead }, { silent: true }),
    { revalidateOnFocus: false },
  );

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
        const isMcq = String(cv.type ?? prev?.type ?? '').toUpperCase() === 'MCQ';
        const isEditable = typeof cv.isEditable === 'boolean' ? cv.isEditable : prev?.isEditable ?? undefined;
        const mcqOptions = cv.mcqOptions ?? prev?.mcqOptions ?? undefined;
        const shouldSeedEditableMcqValue = isMcq && isEditable === true && !prev?.value && mcqOptions?.length;
        return {
          name: cv.placeholder,
          displayName: cv.name,
          value: prev?.value ?? (shouldSeedEditableMcqValue ? serializeEditableMcqOptionsValue(mcqOptions) : ''),
          type: cv.type ?? prev?.type ?? null,
          isRequired: prev?.isRequired ?? cv.isRequired ?? false,
          constraintValues: cv.constraintValues ?? prev?.constraintValues ?? undefined,
          question: cv.question ?? prev?.question ?? undefined,
          mcqOptions,
          isMultiSelect: typeof cv.isMultiSelect === 'boolean' ? cv.isMultiSelect : prev?.isMultiSelect ?? undefined,
          isEditable,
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
    void setFieldTouched('nativeCardsConfig.templateId', true, false);
  };

  const templateIdError = getIn(errors, 'nativeCardsConfig.templateId');
  const showTemplateIdError =
    Boolean(templateIdError) && (Boolean(getIn(touched, 'nativeCardsConfig.templateId')) || submitCount > 0);

  const handleMcqOptionsChange = (tabKey: string, varName: string, options: string[]) => {
    const card = cardsByKey[tabKey];
    if (!card) return;
    const serializedValue = serializeEditableMcqOptionsValue(options);
    const variables = card.variables.map(v =>
      v.name === varName ? { ...v, mcqOptions: options, value: serializedValue } : v,
    );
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
      return Boolean(getIn(touched, path));
    },
    [cardsByKey, getVariableValueErrorMessage, touched],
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
  const checkedPlacementIds = useMemo(
    () =>
      (values.placementAssets ?? [])
        .filter(row => row?.isPlacementChecked !== false)
        .map(row => String(row?.placementId ?? '').trim())
        .filter(Boolean),
    [values.placementAssets],
  );

  const isDv360Creative = useMemo(
    () =>
      targetsDv360({
        adItemChannelCodes: getDspChannelCodesFromAdItem(adItem ?? undefined),
        templateChannelConfig,
        channelGroupCodes: getDv360ChannelCodesFromGroups(channelGroups),
        placementIds: checkedPlacementIds,
      }),
    [adItem, templateChannelConfig, channelGroups, checkedPlacementIds],
  );
  const linkedPlacements = useMemo(
    () => buildLinkedPlacements(templateChannelConfig, channelGroups),
    [templateChannelConfig, channelGroups],
  );

  const syncDv360CreativeDimensionForCard = useCallback(
    async (tabKey: string, card: NativeCardConfigFormCard) => {
      if (!isDv360Creative || !cardHasCreativeDimensionVariable(card.variables)) return card;
      const dimensionValue = (await resolveCreativeDimensionFromCardVariables(card.variables)) ?? '';
      const variables = applyCreativeDimensionToCardVariables(card.variables, dimensionValue);
      if (JSON.stringify(variables) === JSON.stringify(card.variables)) return card;
      return { ...card, variables };
    },
    [isDv360Creative],
  );

  const commitCardUpdate = useCallback(
    (tabKey: string, card: NativeCardConfigFormCard) => {
      setFieldValue('nativeCardsConfig', {
        templateId,
        cardsByKey: { ...cardsByKey, [tabKey]: card },
      });
    },
    [cardsByKey, setFieldValue, templateId],
  );

  /** Signature of main-asset URLs per tab — used to backfill hidden `creative_dimension` without looping on every formik tick. */
  const dv360MainAssetSignature = useMemo(() => {
    if (!isDv360Creative) return '';
    return Object.entries(cardsByKey)
      .map(([tabKey, card]) => {
        const main = findMainAssetInCardVariables(card?.variables ?? []);
        return `${tabKey}:${main?.kind ?? ''}:${main?.url ?? ''}`;
      })
      .sort()
      .join('|');
  }, [isDv360Creative, cardsByKey]);

  useEffect(() => {
    if (!isDv360Creative || !templateId) return;
    let cancelled = false;
    const run = async () => {
      const updates: Array<[string, NativeCardConfigFormCard]> = [];
      for (const [tabKey, card] of Object.entries(cardsByKey)) {
        if (!card?.variables?.length || !cardHasCreativeDimensionVariable(card.variables)) continue;
        const updated = await syncDv360CreativeDimensionForCard(tabKey, card);
        if (updated !== card) updates.push([tabKey, updated]);
      }
      if (cancelled || updates.length === 0) return;
      const merged = { ...cardsByKey };
      for (const [tabKey, card] of updates) merged[tabKey] = card;
      setFieldValue('nativeCardsConfig', { templateId, cardsByKey: merged });
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [isDv360Creative, templateId, dv360MainAssetSignature, syncDv360CreativeDimensionForCard, setFieldValue]);

  const handleVariableChange = (tabKey: string, varName: string, val: string) => {
    const card = cardsByKey[tabKey];
    if (!card) return;
    const variables = card.variables.map(v => (v.name === varName ? { ...v, value: val } : v));
    const nextCard = { ...card, variables };
    commitCardUpdate(tabKey, nextCard);

    const mainAssetChanged =
      isMainAssetImageVariable({ placeholder: varName }) || isMainAssetVideoVariable({ placeholder: varName });
    if (isDv360Creative && mainAssetChanged) {
      void syncDv360CreativeDimensionForCard(tabKey, nextCard).then(updated => {
        if (updated !== nextCard) commitCardUpdate(tabKey, updated);
      });
    }
  };

  /** Field-count subtitle shown next to the panel title (e.g. "4 fields"). */
  const renderTabSubtitle = (tab: NativeCardTabDescriptor) => {
    const card = templateCards[tab.cardIndex];
    const count = isDv360Creative
      ? (card?.variables ?? []).filter(v => !isCreativeDimensionPlaceholder(v.placeholder)).length
      : card?.variables.length ?? 0;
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
            cardVariables={variables}
            card={formCard ?? { templateType: activeTab.formType, variables: [] }}
            disabled={isDisabled}
            hideCreativeDimensionForDv360={isDv360Creative}
            iabLeadVariables={(iabLeadVariables ?? []) as OffsiteVariable[]}
            onVariableChange={(name, val) => handleVariableChange(activeTab.key, name, val)}
            onMcqOptionsChange={(name, options) => handleMcqOptionsChange(activeTab.key, name, options)}
            getVariableValueErrorMessage={ph => getVariableValueErrorMessage(activeTab.key, ph)}
            shouldShowVariableValueError={ph => shouldShowVariableValueError(activeTab.key, ph)}
            onVariableValueBlur={ph => touchVariableValue(activeTab.key, ph)}
          />
        ) : (
          <GeneralCardPanel
            cardVariables={variables}
            card={formCard ?? { templateType: activeTab.formType, variables: [] }}
            disabled={isDisabled}
            hideCreativeDimensionForDv360={isDv360Creative}
            onVariableChange={(name, val) => handleVariableChange(activeTab.key, name, val)}
            onMcqOptionsChange={(name, options) => handleMcqOptionsChange(activeTab.key, name, options)}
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
          <Field label="Templates" required errorMessage={showTemplateIdError ? templateIdError : undefined}>
            <CarterSelect
              options={templateSelectOptions}
              value={templateId}
              onChange={e => handleTemplateChange(String(e?.target?.value ?? ''))}
              placeholder={isLoadingTemplates ? 'Loading templates…' : 'Select a template'}
              disabled={isViewMode || isLoadingTemplates}
              isLoading={isLoadingTemplates}
              hasMore={hasMore}
              onSearch={handleTemplateSearch}
              onLoadMore={loadMore}
              fallbackLabel={
                selectedTemplate
                  ? String((selectedTemplate as { templateName?: string }).templateName ?? '').trim() || undefined
                  : undefined
              }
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
