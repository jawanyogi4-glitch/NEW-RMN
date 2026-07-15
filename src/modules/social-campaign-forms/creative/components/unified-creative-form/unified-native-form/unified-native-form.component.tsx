import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Typography, CarterSelect, CarterAccordion, carterColors, CarterDrawer } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { LayoutGrid, TriangleAlert } from 'lucide-react';
import { ImageIcon } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import Field from '@/components/field/field.component';
import { showAlert } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import DynamicFieldRenderer from '@/modules/social-campaign-forms/components/dynamic-field-renderer.component';
import type { NativeOffsiteTemplateFormState } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
  type UnifiedPlacementWithChannelGroup,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { useUnifiedPlacementSelectionActions } from '@/modules/social-campaign-forms/creative/hooks/use-unified-placement-selection-actions.hook';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import {
  useOffsiteNativeTemplates,
  useOffsiteTemplateById,
} from '@/modules/social-campaign-forms/creative/hooks/use-offsite-native-templates.hook';
import {
  buildTemplateVariablesPayload,
  getDspChannelCodesFromAdItem,
  getMainImageVariableKey,
  getPlacementIdsFromChannelGroups,
  isNativeImageVariable,
  normalizeTemplateVariableUrl,
  parseOffsiteTemplateVariables,
} from '@/modules/social-campaign-forms/creative/utils/native-offsite-template.util';
import {
  applyNativeMainImageToPlacements,
  mergeTemplateVariablesIntoNativePlacementRows,
} from '@/modules/social-campaign-forms/creative/utils/native-placement-sync.util';
import {
  getLockedPlacementIdsFromTemplate,
  syncLockedTemplatePlacementRows,
} from '@/modules/social-campaign-forms/creative/utils/native-template-locked-placements.util';
import { mapTemplateVariableToDspTranslation } from '@/modules/social-campaign-forms/creative/utils/template-variable-to-dsp-translation.util';
import { isUnifiedPlacementRowChecked } from '../common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import UnifiedCreativePlacementSelection from '../common/unified-creative-placement-selection/unified-creative-placement-selection.component';
import { placementNameFieldsForApi } from '../common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import CreativeAssetSelectionDialog from '../common/creative-asset-selection-dialog/creative-asset-selection-dialog.component';
import UnifiedCreativeAssetPreview from '../common/unified-creative-asset-preview/unified-creative-asset-preview.component';
import UnifiedCreativePreview from '../common/unified-creative-preview/unified-creative-preview.component';
import CopiedFromWarning from '../common/copied-from-warning/copied-from-warning.component';
import UnifiedNativeCardsForm from './unified-native-cards-form-root.component';
import styles from './unified-native-form.module.scss';

const mediaService = new MediaService();

type UnifiedNativeFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

type AuthoringMode = 'upload' | 'templates';

const UnifiedNativeForm = ({ channelGroups }: UnifiedNativeFormProps) => {
  const { errors, values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const { isViewMode } = useCreativeFormContext();
  const { adItem } = useAdItemDetails();

  // The form supports two authoring modes — legacy "Upload" (image-per-placement) and the
  // new "Templates" cards flow that produces `nativeCards[].nativeCardConfig`. New creatives
  // always default to "templates"; the "upload" branch is preserved only so legacy creatives
  // hydrated from the API continue to render correctly.
  const authoringMode: AuthoringMode = (values.nativeAuthoringMode as AuthoringMode | undefined) ?? 'templates';

  const cardsTemplateId = values.nativeCardsConfig?.templateId?.trim() ?? '';
  const { selectedTemplate: cardsSelectedTemplate } = useOffsiteTemplateById(
    authoringMode === 'templates' && cardsTemplateId ? cardsTemplateId : undefined,
    values.adType === 'NATIVE',
  );

  const lockedPlacementIds = useMemo(
    () => (authoringMode === 'templates' ? getLockedPlacementIdsFromTemplate(cardsSelectedTemplate) : undefined),
    [authoringMode, cardsSelectedTemplate],
  );

  const { onChannelToggle, onPlacementCheck } = useUnifiedPlacementSelectionActions(channelGroups, {
    exclusiveSinglePlacementSelection: authoringMode === 'templates',
    lockedPlacementIds,
  });

  const [templateSearch, setTemplateSearch] = useState('');
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [previewSelectionUrl, setPreviewSelectionUrl] = useState<string | null>(null);
  const filePickerRef = useRef<FilePickerDropzoneHandle>(null);
  const assetDialogContextRef = useRef<UnifiedPlacementWithChannelGroup>(null);

  const templateFiltersResolved = useMemo(() => {
    const channels = getDspChannelCodesFromAdItem(adItem ?? undefined);
    const placementIds = getPlacementIdsFromChannelGroups(channelGroups);
    return {
      channels: channels.length > 0 ? channels : undefined,
      enabled: true as const,
      placementIds: placementIds.length > 0 ? placementIds : undefined,
      search: templateSearch.trim() || undefined,
    };
  }, [adItem, channelGroups, templateSearch]);

  const { templates, isLoadingTemplates, hasMore, loadMore } = useOffsiteNativeTemplates({
    filters: templateFiltersResolved,
    enabled: values.adType === 'NATIVE',
  });

  const handleTemplateSearch = useCallback((search?: string) => {
    setTemplateSearch(search?.trim() ?? '');
  }, []);

  const templateId = values.nativeOffsiteTemplate?.templateId?.trim() ?? '';
  const { selectedTemplate, isLoadingTemplate } = useOffsiteTemplateById(
    templateId || undefined,
    values.adType === 'NATIVE',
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

  const variableRows = useMemo(
    () => parseOffsiteTemplateVariables(selectedTemplate?.templateVariables),
    [selectedTemplate],
  );
  const mainImageKey = useMemo(() => getMainImageVariableKey(variableRows), [variableRows]);
  const vars = values.nativeOffsiteTemplate?.variables ?? {};
  const varsJson = JSON.stringify(vars);
  const varsRef = useRef(vars);
  useEffect(() => {
    varsRef.current = vars;
  }, [vars]);

  const nonImgDspFields = useMemo(
    () => variableRows.filter(v => !isNativeImageVariable(v)).map(mapTemplateVariableToDspTranslation),
    [variableRows],
  );

  const imgPreviewUrls = useMemo(() => {
    const variables = JSON.parse(varsJson) as Record<string, unknown>;
    return variableRows
      .filter(isNativeImageVariable)
      .map(r => normalizeTemplateVariableUrl(variables[r.variable]))
      .filter(Boolean) as string[];
  }, [variableRows, varsJson]);

  const persistNativeTemplate = useCallback(
    (next: NativeOffsiteTemplateFormState) => {
      setFieldValue('nativeOffsiteTemplate', next);
    },
    [setFieldValue],
  );

  const placementAssetsRef = useRef(values.placementAssets);
  useEffect(() => {
    placementAssetsRef.current = values.placementAssets;
  }, [values.placementAssets]);

  useEffect(() => {
    if (!lockedPlacementIds?.size) return;
    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(placementAssetsRef.current)
      ? [...placementAssetsRef.current]
      : [];
    const synced = syncLockedTemplatePlacementRows(current, lockedPlacementIds, channelGroups);
    if (synced) setFieldValue('placementAssets', synced);
  }, [lockedPlacementIds, channelGroups, setFieldValue]);

  const syncPlacementsFromVariables = useCallback(
    async (nextVars: Record<string, unknown>, tid: string) => {
      if (!tid || !selectedTemplate) return;
      const rows = parseOffsiteTemplateVariables(selectedTemplate.templateVariables);
      const payload = buildTemplateVariablesPayload(rows, nextVars);
      const mainKey = getMainImageVariableKey(rows);
      const mainUrl = mainKey ? normalizeTemplateVariableUrl(nextVars[mainKey]) : '';

      const currentRows: UnifiedPlacementAssetFormRow[] = Array.isArray(placementAssetsRef.current)
        ? [...placementAssetsRef.current]
        : [];

      if (!mainUrl || !mainKey) {
        setFieldValue('placementAssets', mergeTemplateVariablesIntoNativePlacementRows(currentRows, tid, payload));
        return;
      }

      let dims: { width: number; height: number } | null = null;
      try {
        dims = await mediaService.getImageDimensionFromURL(mainUrl);
      } catch {
        dims = null;
      }
      if (!dims?.width || !dims?.height) {
        showAlert({ title: 'Could not read image dimensions.', variant: 'warning' });
        setFieldValue('placementAssets', mergeTemplateVariablesIntoNativePlacementRows(currentRows, tid, payload));
        return;
      }

      const { placementAssets } = applyNativeMainImageToPlacements(
        currentRows,
        channelGroups,
        tid,
        payload,
        mainUrl,
        dims,
      );
      setFieldValue('placementAssets', placementAssets);
      const enabledPlacementIds = placementAssets
        .filter(row => isUnifiedPlacementRowChecked(row))
        .map(row => String(row.placementId ?? ''))
        .filter(Boolean);
      setFieldValue('displayEnabledPlacementIds', enabledPlacementIds);
    },
    [channelGroups, selectedTemplate, setFieldValue],
  );

  const onTemplateSelect = useCallback(
    (id: string) => {
      persistNativeTemplate({ templateId: id, variables: {} });
      setFieldValue('placementAssets', []);
      setFieldValue('displayEnabledPlacementIds', []);
      setPreviewSelectionUrl(null);
    },
    [persistNativeTemplate, setFieldValue],
  );

  useEffect(() => {
    setPreviewSelectionUrl(null);
  }, [templateId]);

  const onNativeVariableChange = useCallback(
    async (key: string, val: unknown) => {
      const tid = values.nativeOffsiteTemplate?.templateId ?? '';
      const nextVars = { ...varsRef.current, [key]: val };
      persistNativeTemplate({ templateId: tid, variables: nextVars });
      await syncPlacementsFromVariables(nextVars, tid);
    },
    [persistNativeTemplate, syncPlacementsFromVariables, values.nativeOffsiteTemplate?.templateId],
  );

  const handleImageVariableUpload = useCallback(
    async (variableKey: string, urls: string[]) => {
      const url = (urls[0] || '').trim();
      if (!url) return;
      await onNativeVariableChange(variableKey, url);
    },
    [onNativeVariableChange],
  );

  const openAssetDialogForPlacement = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g =>
        g.placements.some((p: UnifiedDisplayPlacementEntry) => String(p.placementId) === String(placement.placementId)),
      ) ?? null;
    const placementId = String(placement.placementId);
    let linkedAssetUrl: string | undefined;
    if (Array.isArray(values.placementAssets)) {
      const row = values.placementAssets.find(a => String(a.placementId) === placementId);
      const u = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
      if (u) linkedAssetUrl = u;
    }
    assetDialogContextRef.current = { channelGroup: group, placement, linkedAssetUrl };
    setAssetDialogOpen(true);
  };

  const closeAssetDialog = () => {
    setAssetDialogOpen(false);
    assetDialogContextRef.current = null;
  };

  const onApplyAssetSelection = (selectedUrl: string) => {
    const url = selectedUrl.trim();
    if (!url) return;

    const placement = assetDialogContextRef.current?.placement;
    if (!placement) return;

    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];

    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);

    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        placementId,
        assetUrl: url,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
      };
    } else {
      const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
      current.push({
        placementId,
        assetUrl: url,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }

    setFieldValue('placementAssets', current);
    closeAssetDialog();
  };

  return (
    <div className={styles.native_forms_stack}>
      <FormCardLayout
        headerProps={{
          icon: <ImageIcon />,
          title: 'Creative Upload',
          subTitle:
            authoringMode === 'templates'
              ? 'Upload all the relevant images as per the placements selected, in High Definition'
              : 'Select an offsite template and fill the template fields. Upload a main image to enable placement matching.',
        }}
      >
        <CopiedFromWarning />
        {authoringMode === 'templates' ? (
          <UnifiedNativeCardsForm channelGroups={channelGroups} />
        ) : (
          <div className={styles.upload_section}>
            <div className={styles.toolbar}>
              <Field label="Template" required fullWidth>
                <CarterSelect
                  options={templateSelectOptions}
                  value={templateId}
                  onChange={e => {
                    const v = e?.target?.value ?? '';
                    onTemplateSelect(String(v));
                  }}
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

            <div className={styles.upload_body}>
              <div className={styles.upload_preview_row}>
                <div className={styles.upload_fields_column}>
                  {templateId ? (
                    <div className={styles.template_details_section}>
                      <CarterAccordion
                        variant="secondary"
                        backgroundColor={carterColors['grey-300']}
                        hoverColor={carterColors['grey-100']}
                        defaultOpen
                        title={
                          <Typography variant="body-semibold" color={carterColors['text-900']}>
                            Template Details
                          </Typography>
                        }
                        contentPadding={12}
                        headerHeight={56}
                        themeProps={{
                          container: {
                            style: { border: `1px solid ${carterColors['grey-300']}`, borderRadius: '8px' },
                          },
                        }}
                      >
                        <div className={styles.template_accordion_body}>
                          {isLoadingTemplate ? (
                            <Typography variant="body-regular" color="textSecondary">
                              Loading template…
                            </Typography>
                          ) : (
                            <>
                              <div className={styles.fields_grid}>
                                {variableRows.map(v => {
                                  if (isNativeImageVariable(v)) {
                                    const isMain = mainImageKey === v.variable;
                                    const previewUrl = normalizeTemplateVariableUrl(vars[v.variable]);
                                    return (
                                      <div key={v.variable} className={styles.img_field}>
                                        <Field label={v.name} fullWidth>
                                          <div className={styles.native_image_preview_stack}>
                                            {previewUrl ? (
                                              <>
                                                <UnifiedCreativeAssetPreview
                                                  url={previewUrl}
                                                  assetType="image"
                                                  onClear={
                                                    isViewMode
                                                      ? undefined
                                                      : () => void onNativeVariableChange(v.variable, '')
                                                  }
                                                />
                                                <div className={styles.asset_url_hint}>
                                                  <Typography variant="caption-regular" color="textSecondary">
                                                    {isMain
                                                      ? 'This image is used for placement matching.'
                                                      : 'Remove the image to upload a different one.'}
                                                  </Typography>
                                                </div>
                                              </>
                                            ) : (
                                              <FilePickerDropzone
                                                ref={isMain ? filePickerRef : undefined}
                                                uploadOnSelect
                                                handleFileSelect={urls => handleImageVariableUpload(v.variable, urls)}
                                                secondaryTitle={
                                                  isMain
                                                    ? 'Upload main image (JPEG or PNG). Used for placement matching.'
                                                    : 'Supports JPEG or PNG formats'
                                                }
                                                acceptTypes="image/*"
                                                multiple={false}
                                                disabled={isViewMode}
                                              />
                                            )}
                                          </div>
                                        </Field>
                                      </div>
                                    );
                                  }
                                  const field = mapTemplateVariableToDspTranslation(v);
                                  return (
                                    <DynamicFieldRenderer
                                      key={v.variable}
                                      field={field}
                                      value={vars[v.variable]}
                                      onChange={(key, val) => {
                                        void onNativeVariableChange(key, val);
                                      }}
                                      disabled={isViewMode}
                                      allFields={nonImgDspFields}
                                      formValues={vars as Record<string, unknown>}
                                    />
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      </CarterAccordion>
                    </div>
                  ) : (
                    <div className={styles.template_empty_state}>
                      <Typography variant="body-regular" color="textSecondary">
                        Select a template to configure creative assets and copy.
                      </Typography>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </FormCardLayout>

      <FormCardLayout
        headerProps={{
          icon: <LayoutGrid size={22} />,
          title: 'Manage Placements',
          subTitle:
            authoringMode === 'templates'
              ? 'Placements are set by your template. Other placements are shown for reference only.'
              : 'Choose where your ad runs. Placements that match your main image aspect ratio can be filled automatically when you upload.',
        }}
      >
        <div className={styles.placement_section}>
          <div className={styles.placement_container}>
            <div className={styles.placement_list_full}>
              <UnifiedCreativePlacementSelection
                channelGroups={channelGroups}
                placementAssets={values.placementAssets ?? []}
                notesActionEnabled={authoringMode === 'upload' && imgPreviewUrls.length > 0}
                placementAssetThumbnailMode="image"
                exclusiveSinglePlacementSelection={authoringMode === 'templates'}
                lockedPlacementIds={lockedPlacementIds}
                hideEmptyPlacementThumbnail={authoringMode === 'templates'}
                onChannelToggle={onChannelToggle}
                onPlacementCheck={onPlacementCheck}
                onNotesClick={openAssetDialogForPlacement}
                onPlacementAssetImageClick={url => setPreviewSelectionUrl(url)}
              />
            </div>
            {authoringMode === 'upload' && (
              <div className={styles.preview_wrapper}>
                <UnifiedCreativePreview url={previewSelectionUrl} type="image" />
              </div>
            )}
          </div>
          {!!errors.placementAssets && (
            <div className={styles.error_container}>
              <TriangleAlert size={16} color={carterColors['red-500']} />
              <Typography color={carterColors['red-500']}>{errors.placementAssets}</Typography>
            </div>
          )}
        </div>
      </FormCardLayout>

      <CarterDrawer anchor="right" open={assetDialogOpen} onClose={closeAssetDialog}>
        <CreativeAssetSelectionDialog
          availableAssets={imgPreviewUrls}
          placementWithChannel={assetDialogContextRef.current}
          onClose={closeAssetDialog}
          onApply={onApplyAssetSelection}
          onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
          adType={values.adType ?? undefined}
        />
      </CarterDrawer>
    </div>
  );
};

export default UnifiedNativeForm;
