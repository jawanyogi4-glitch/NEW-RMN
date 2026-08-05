import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
import { Badge, Button, CarterMultiSelect, Typography, carterColors } from 'shyftlabs-dsl';
import { Info } from 'lucide-react';
import { Dialog } from '@/lib/material-ui';
import { CloseIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import MediaService from '@/services/media/media.service';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';
import {
  matchPlacementAdSize,
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
  type UnifiedPlacementWithChannelGroup,
} from '../helpers/unified-display-ad.helper';
import {
  detectAdSizesFromTagOrUrl,
  detectImageUrlsFromCode,
  extractAdSizesFromZip,
  HTML5_CODE_PLACEHOLDER,
  HTML5_THIRD_PARTY_SUPPORTED_CHANNEL_CODES,
  UNIFIED_DISPLAY_HTML_BEST_PRACTICES,
} from '../helpers/unified-all-ad.helper';
import {
  applyExtraSizes,
  computeOrphanedPlacementRemoval,
  computeOrphanedSizeRemoval,
  computePlacementSizeAdditions,
  computePlacementSizes,
  mergeDetectedSizes,
  parseSingleCustomSize,
  type ChannelToggleFn,
  type PlacementCheckFn,
} from '../helpers/unified-display-sizes.helper';
import BestPracticesAccordion from '../components/unified-creative-form/common/best-practices-accordion/best-practices-accordion.component';
import ZipUploadStatusCard from '../components/unified-creative-form/common/zip-upload-status-card/zip-upload-status-card.component';
import styles from '../components/unified-creative-form/unified-display-form/unified-display-form.module.scss';

export function useUnifiedHtml5Display(
  channelGroups: UnifiedDisplayChannelGroup[],
  onPlacementCheck: PlacementCheckFn,
  onChannelToggle: ChannelToggleFn,
) {
  const { values, setFieldValue, errors } = useFormikContext<UnifiedCreativeFormInput>();
  const hookChangingPlacementsRef = useRef(false);

  const placementSizes = useMemo(() => computePlacementSizes(channelGroups), [channelGroups]);

  const [html5InputMode, setHtml5InputMode] = useState<'upload' | 'paste'>('upload');
  const [html5PasteCode, setHtml5PasteCode] = useState('');
  const [html5ZipUrl, setHtml5ZipUrl] = useState<string | null>(null);
  const [html5BackupImageUrl, setHtml5BackupImageUrl] = useState<string | null>(null);
  const [html5ZipStatus, setHtml5ZipStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [html5ZipFileMeta, setHtml5ZipFileMeta] = useState<{ name: string; size: number } | null>(null);
  const html5EditInitialized = useRef(false);

  useEffect(() => {
    html5EditInitialized.current = false;
  }, [values.sourceId]);

  useEffect(() => {
    if (html5EditInitialized.current) return;
    const assets = Array.isArray(values.placementAssets) ? values.placementAssets : [];
    const first = assets.find(a => a?.assetUrl?.trim());
    if (!first?.assetUrl?.trim()) return;

    const assetUrl = first.assetUrl.trim();
    const assetType = (first as { assetType?: string }).assetType;
    const backupUrl = (first as { backupImageUrl?: string }).backupImageUrl?.trim() ?? null;

    if (assetType === EnumDisplayAssetType.HtmlCode) {
      setHtml5InputMode('paste');
      setHtml5PasteCode(assetUrl);
    } else if (assetType === EnumDisplayAssetType.HtmlZip) {
      setHtml5InputMode('upload');
      setHtml5ZipUrl(assetUrl);
      setHtml5ZipStatus('success');
      let filename = assetUrl;
      try {
        filename = decodeURIComponent(new URL(assetUrl).pathname.split('/').pop() || assetUrl);
      } catch {
        // keep filename as assetUrl
      }
      setHtml5ZipFileMeta({ name: filename, size: 0 });
      fetch(assetUrl, { method: 'HEAD' })
        .then(res => {
          const len = res.headers.get('content-length');
          if (len) setHtml5ZipFileMeta({ name: filename, size: parseInt(len, 10) });
        })
        .catch(() => undefined);
    } else {
      return;
    }

    if (backupUrl) setHtml5BackupImageUrl(backupUrl);
    html5EditInitialized.current = true;
  }, [values.placementAssets]);
  const [html5ZipError, setHtml5ZipError] = useState('');
  const [html5Uploading, setHtml5Uploading] = useState(false);
  const [extraSizes, setExtraSizes] = useState<string[]>([]);
  const [html5SizeSelectKey, setHtml5SizeSelectKey] = useState(0);
  const [html5ZipDialogOpen, setHtml5ZipDialogOpen] = useState(false);
  const [html5ZipStagedUrl, setHtml5ZipStagedUrl] = useState<string | null>(null);
  const [html5DialogZipStatus, setHtml5DialogZipStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [html5DialogZipFileMeta, setHtml5DialogZipFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [html5DialogZipError, setHtml5DialogZipError] = useState('');
  const [html5DialogZipUploading, setHtml5DialogZipUploading] = useState(false);
  const [html5PlacementPasteCode, setHtml5PlacementPasteCode] = useState('');
  const [html5DialogPasteError, setHtml5DialogPasteError] = useState('');
  const [html5PasteError, setHtml5PasteError] = useState('');
  const html5ZipPlacementRef = useRef<UnifiedPlacementWithChannelGroup | null>(null);

  const currentAssetType = html5InputMode === 'paste' ? EnumDisplayAssetType.HtmlCode : EnumDisplayAssetType.HtmlZip;

  const handleDialogZipSelect = async (files: FileList) => {
    const file = files[0];
    if (!file) return;
    setHtml5DialogZipFileMeta({ name: file.name, size: file.size });
    if (file.size > MAX_ZIP_BYTES) {
      setHtml5DialogZipStatus('error');
      setHtml5DialogZipError('File exceeds the 50 MB limit. Please upload a smaller ZIP.');
      setHtml5ZipStagedUrl(null);
      return;
    }
    setHtml5DialogZipError('');
    setHtml5DialogZipStatus('uploading');
    setHtml5DialogZipUploading(true);
    try {
      const mediaService = new MediaService();
      const result = await mediaService.uploadMediaViaPresignedUrl(file, file.name);
      const raw = result.downloadUrl || result.signedUrl;
      const url = raw?.split(/\s/).join('') ?? '';
      if (url) {
        setHtml5ZipStagedUrl(url);
        setHtml5DialogZipStatus('success');
      } else {
        setHtml5DialogZipStatus('error');
        setHtml5DialogZipError('Upload failed: no URL returned.');
      }
    } catch (err) {
      setHtml5DialogZipStatus('error');
      setHtml5DialogZipError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setHtml5DialogZipUploading(false);
    }
  };

  const replaceDialogZip = () => {
    setHtml5DialogZipStatus('idle');
    setHtml5DialogZipFileMeta(null);
    setHtml5DialogZipError('');
    setHtml5ZipStagedUrl(null);
  };

  const addExtraSizes = (detected: string[]) => {
    setExtraSizes(prev => applyExtraSizes(detected, placementSizes, prev));
  };

  const addPlacementSizesToSelection = (placement: UnifiedDisplayPlacementEntry) => {
    const { extraToAdd, toSelect } = computePlacementSizeAdditions(
      placement,
      placementSizes,
      (values.size ?? []) as string[],
    );
    if (extraToAdd.length > 0) setExtraSizes(prev => applyExtraSizes(extraToAdd, placementSizes, prev));
    if (toSelect.length > 0) setFieldValue('size', [...((values.size ?? []) as string[]), ...toSelect]);
  };

  const removeOrphanedSizes = (deselectedIds: string[]) => {
    const result = computeOrphanedSizeRemoval(
      deselectedIds,
      (values.placementAssets ?? []) as UnifiedPlacementAssetFormRow[],
      (values.size ?? []) as string[],
      extraSizes,
    );
    if (!result) return;
    setFieldValue('size', result.newSizes);
    setExtraSizes(result.newExtraSizes);
  };

  const applyAssetToMatchingPlacements = (
    sizes: string[],
    assetUrl: string,
    backupUrl: string | null,
    basePlacements?: UnifiedPlacementAssetFormRow[],
  ) => {
    const trimmed = assetUrl.trim();
    if (!trimmed || sizes.length === 0) return;
    const current: UnifiedPlacementAssetFormRow[] =
      basePlacements !== undefined
        ? [...basePlacements]
        : Array.isArray(values?.placementAssets)
        ? [...values.placementAssets]
        : [];
    let changed = false;
    channelGroups.forEach(group => {
      if (!HTML5_THIRD_PARTY_SUPPORTED_CHANNEL_CODES.has(group.channelCode)) return;
      group.placements.forEach(placement => {
        const matchedSize = matchPlacementAdSize(placement, sizes);
        if (!matchedSize) return;
        const placementId = String(placement.placementId);
        const idx = current.findIndex(a => String(a.placementId) === placementId);
        const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
        const backupImageUrl = backupUrl ? { backupImageUrl: backupUrl } : {};
        if (idx >= 0) {
          current[idx] = {
            ...current[idx],
            assetUrl: trimmed,
            assetType: currentAssetType,
            isPlacementChecked: true,
            creativeSize: matchedSize,
            ...backupImageUrl,
          };
        } else {
          current.push({
            placementId,
            assetUrl: trimmed,
            assetType: currentAssetType,
            isPlacementChecked: true,
            creativeSize: matchedSize,
            ...backupImageUrl,
            ...placementNameFieldsForApi(placement),
            ...(aspectRatio ? { aspectRatio } : {}),
          });
        }
        changed = true;
      });
    });
    if (changed) {
      hookChangingPlacementsRef.current = true;
      setFieldValue('placementAssets', current);
    }
  };

  const getActiveAssetSource = () => (html5InputMode === 'paste' ? html5PasteCode.trim() : html5ZipUrl ?? '');

  const onHtml5PasteCodeChange = (code: string) => {
    setHtml5PasteCode(code);
    setExtraSizes([]);
    setFieldValue('size', []);
    hookChangingPlacementsRef.current = true;
    setFieldValue('placementAssets', []);
    setHtml5SizeSelectKey(k => k + 1);
    if (!code.trim()) {
      setHtml5PasteError('');
      return;
    }
    const looksLikeHtml = /^<!DOCTYPE|^<html|^</i.test(code.trim());
    if (!looksLikeHtml) {
      setHtml5PasteError('Must be valid HTML5 ad code starting with a tag (e.g. <!DOCTYPE html> or <html>).');
    } else {
      const detected = detectAdSizesFromTagOrUrl(code);
      const images = detectImageUrlsFromCode(code);
      const missing: string[] = [];
      if (detected.length === 0) missing.push('an ad size (e.g. <meta name="ad.size" content="width=300,height=250">)');
      if (images.length === 0) missing.push('an image asset (e.g. <img src="...">)');
      setHtml5PasteError(missing.length > 0 ? `Could not detect ${missing.join(' and ')} in your HTML code.` : '');
    }
    const detected = detectAdSizesFromTagOrUrl(code);
    setExtraSizes(detected.filter(s => !placementSizes.includes(s)));
    setFieldValue('size', detected);
    applyAssetToMatchingPlacements(detected, code, null, []);
  };

  const onHtml5SizeChange = (selected: string[], reason: string) => {
    const currentSizes = (values.size ?? []) as string[];
    const activeSource = getActiveAssetSource();
    if (reason === 'createOption') {
      const newItems = selected.filter(s => !currentSizes.includes(s));
      const typed = parseSingleCustomSize(newItems[0] ?? '');
      if (typed) {
        const next = [...currentSizes, typed];
        setFieldValue('size', next);
        if (!placementSizes.includes(typed)) setExtraSizes(prev => (prev.includes(typed) ? prev : [...prev, typed]));
        setHtml5SizeSelectKey(k => k + 1);
        if (activeSource) applyAssetToMatchingPlacements(next, activeSource, html5BackupImageUrl);
      }
    } else {
      setFieldValue('size', selected);
      const currentAssets = (values.placementAssets ?? []) as UnifiedPlacementAssetFormRow[];
      const orphaned = computeOrphanedPlacementRemoval(selected, channelGroups, currentAssets);
      const base = orphaned ?? currentAssets;
      if (activeSource && selected.length > 0) {
        applyAssetToMatchingPlacements(selected, activeSource, html5BackupImageUrl, base);
      } else if (orphaned) {
        hookChangingPlacementsRef.current = true;
        setFieldValue('placementAssets', orphaned);
      }
    }
  };

  const MAX_ZIP_BYTES = 50 * 1024 * 1024; // 50 MB

  const handleHtml5MainZipSelect = async (files: FileList) => {
    const file = files[0];
    if (!file) return;
    html5EditInitialized.current = true;
    setHtml5ZipFileMeta({ name: file.name, size: file.size });
    if (file.size > MAX_ZIP_BYTES) {
      setHtml5ZipStatus('error');
      setHtml5ZipError('File exceeds the 50 MB limit. Please upload a smaller ZIP.');
      return;
    }
    setHtml5ZipStatus('uploading');
    setHtml5ZipError('');
    const detected = await extractAdSizesFromZip(file);
    addExtraSizes(detected);
    const merged = mergeDetectedSizes(detected, (values.size ?? []) as string[]);
    setFieldValue('size', merged);
    setHtml5Uploading(true);
    try {
      const mediaService = new MediaService();
      const result = await mediaService.uploadMediaViaPresignedUrl(file, file.name);
      const raw = result.downloadUrl || result.signedUrl;
      const url = raw?.split(/\s/).join('') ?? '';
      if (url) {
        setHtml5ZipUrl(url);
        applyAssetToMatchingPlacements(merged, url, html5BackupImageUrl);
        setHtml5ZipStatus('success');
      } else {
        setHtml5ZipStatus('error');
        setHtml5ZipError('Upload failed: no URL returned.');
      }
    } catch (err) {
      setHtml5ZipStatus('error');
      setHtml5ZipError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setHtml5Uploading(false);
    }
  };

  const handleBackupImageSelect = (urls: string[]) => {
    const url = urls[0]?.trim();
    if (!url) return;
    setHtml5BackupImageUrl(url);
    const current = Array.isArray(values.placementAssets)
      ? values.placementAssets.map(row => ({ ...row, backupImageUrl: url }))
      : [];
    if (current.length > 0) {
      hookChangingPlacementsRef.current = true;
      setFieldValue('placementAssets', current);
    }
  };

  const clearBackupImage = () => {
    setHtml5BackupImageUrl(null);
    const current = Array.isArray(values.placementAssets)
      ? values.placementAssets.map(row => ({ ...row, backupImageUrl: undefined }))
      : [];
    if (current.length > 0) {
      hookChangingPlacementsRef.current = true;
      setFieldValue('placementAssets', current);
    }
  };

  const replaceZip = () => {
    setHtml5ZipStatus('idle');
    setHtml5ZipFileMeta(null);
    setHtml5ZipError('');
    setHtml5ZipUrl(null);
    setExtraSizes([]);
    setFieldValue('size', []);
    hookChangingPlacementsRef.current = true;
    setFieldValue('placementAssets', []);
  };

  const openHtml5ZipDialogForPlacement = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    html5ZipPlacementRef.current = { channelGroup: group, placement };
    setHtml5ZipDialogOpen(true);
  };

  const onHtml5DialogPasteCodeChange = (code: string) => {
    setHtml5PlacementPasteCode(code);
    if (!code.trim()) { setHtml5DialogPasteError(''); return; }
    const looksLikeHtml = /^<!DOCTYPE|^<html|^</i.test(code.trim());
    if (!looksLikeHtml) {
      setHtml5DialogPasteError('Must be valid HTML5 ad code starting with a tag (e.g. <!DOCTYPE html> or <html>).');
    } else {
      const detected = detectAdSizesFromTagOrUrl(code);
      const images = detectImageUrlsFromCode(code);
      const missing: string[] = [];
      if (detected.length === 0) missing.push('an ad size (e.g. <meta name="ad.size" content="width=300,height=250">)');
      if (images.length === 0) missing.push('an image asset (e.g. <img src="...">)');
      setHtml5DialogPasteError(missing.length > 0 ? `Could not detect ${missing.join(' and ')} in your HTML code.` : '');
    }
  };

  const closeHtml5ZipDialog = () => {
    setHtml5ZipDialogOpen(false);
    setHtml5ZipStagedUrl(null);
    setHtml5DialogZipStatus('idle');
    setHtml5DialogZipFileMeta(null);
    setHtml5DialogZipError('');
    setHtml5DialogZipUploading(false);
    setHtml5PlacementPasteCode('');
    setHtml5DialogPasteError('');
    html5ZipPlacementRef.current = null;
  };

  const applySinglePlacementAsset = (assetUrl: string, assetType: EnumDisplayAssetType) => {
    const placement = html5ZipPlacementRef.current?.placement;
    if (!placement) return;
    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];
    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);
    const nameFields = placementNameFieldsForApi(placement);
    if (idx >= 0) {
      current[idx] = { ...current[idx], placementId, assetUrl, assetType, isPlacementChecked: true, ...nameFields };
    } else {
      current.push({ placementId, assetUrl, assetType, isPlacementChecked: true, ...nameFields });
    }
    hookChangingPlacementsRef.current = true;
    setFieldValue('placementAssets', current);
    addPlacementSizesToSelection(placement);
    closeHtml5ZipDialog();
  };

  const handleHtml5ZipUpload = (urls: string[]) => {
    const url = urls[0]?.trim();
    if (url) applySinglePlacementAsset(url, EnumDisplayAssetType.HtmlZip);
  };

  const applyPasteCodeToSinglePlacement = () => {
    const code = html5PlacementPasteCode.trim();
    if (code) applySinglePlacementAsset(code, EnumDisplayAssetType.HtmlCode);
  };

  const onHtml5PlacementCheck = (placement: UnifiedDisplayPlacementEntry, checked?: boolean) => {
    if (!checked) removeOrphanedSizes([String(placement.placementId)]);
    onPlacementCheck(placement, checked);
  };

  const onHtml5ChannelToggle = (channelCode: string, checked?: boolean) => {
    if (!checked) {
      const group = channelGroups.find(g => g.channelCode === channelCode);
      if (group) removeOrphanedSizes(group.placements.map(p => String(p.placementId)));
    }
    onChannelToggle(channelCode, checked);
  };

  type UploadModeStash = {
    zipUrl: string | null;
    zipStatus: 'idle' | 'uploading' | 'success' | 'error';
    zipFileMeta: { name: string; size: number } | null;
    zipError: string;
    backupImageUrl: string | null;
    extraSizes: string[];
    size: string[];
    placementAssets: UnifiedPlacementAssetFormRow[];
  };
  type PasteModeStash = {
    pasteCode: string;
    extraSizes: string[];
    size: string[];
    placementAssets: UnifiedPlacementAssetFormRow[];
  };
  const html5ModeStashRef = useRef<{ upload?: UploadModeStash; paste?: PasteModeStash }>({});

  const switchHtml5Mode = (mode: 'upload' | 'paste') => {
    if (mode === html5InputMode) return;
    if (html5InputMode === 'upload') {
      html5ModeStashRef.current.upload = {
        zipUrl: html5ZipUrl,
        zipStatus: html5ZipStatus,
        zipFileMeta: html5ZipFileMeta,
        zipError: html5ZipError,
        backupImageUrl: html5BackupImageUrl,
        extraSizes,
        size: (values.size ?? []) as string[],
        placementAssets: (values.placementAssets ?? []) as UnifiedPlacementAssetFormRow[],
      };
    } else {
      html5ModeStashRef.current.paste = {
        pasteCode: html5PasteCode,
        extraSizes,
        size: (values.size ?? []) as string[],
        placementAssets: (values.placementAssets ?? []) as UnifiedPlacementAssetFormRow[],
      };
    }
    html5EditInitialized.current = true;
    setHtml5InputMode(mode);
    if (mode === 'upload') {
      const s = html5ModeStashRef.current.upload;
      setHtml5ZipUrl(s?.zipUrl ?? null);
      setHtml5ZipStatus(s?.zipStatus ?? 'idle');
      setHtml5ZipFileMeta(s?.zipFileMeta ?? null);
      setHtml5ZipError(s?.zipError ?? '');
      setHtml5BackupImageUrl(s?.backupImageUrl ?? null);
      setExtraSizes(s?.extraSizes ?? []);
      setFieldValue('size', s?.size ?? []);
      hookChangingPlacementsRef.current = true;
      setFieldValue('placementAssets', s?.placementAssets ?? []);
    } else {
      const s = html5ModeStashRef.current.paste;
      setHtml5PasteCode(s?.pasteCode ?? '');
      setExtraSizes(s?.extraSizes ?? []);
      setFieldValue('size', s?.size ?? []);
      hookChangingPlacementsRef.current = true;
      setFieldValue('placementAssets', s?.placementAssets ?? []);
    }
    setHtml5SizeSelectKey(k => k + 1);
  };

  const resetHtml5 = () => {
    setHtml5InputMode('upload');
    setHtml5PasteCode('');
    setHtml5ZipUrl(null);
    setHtml5BackupImageUrl(null);
    setHtml5ZipStatus('idle');
    setHtml5ZipFileMeta(null);
    setHtml5ZipError('');
    setExtraSizes([]);
    setHtml5SizeSelectKey(k => k + 1);
  };

  const html5LocalContentRef = useRef({ zipUrl: html5ZipUrl, pasteCode: html5PasteCode });
  html5LocalContentRef.current = { zipUrl: html5ZipUrl, pasteCode: html5PasteCode };
  useEffect(() => {
    if (hookChangingPlacementsRef.current) {
      hookChangingPlacementsRef.current = false;
      return;
    }
    if (
      !values.placementAssets?.length &&
      (!values.displayCreativeMode || values.displayCreativeMode === 'html5')
    ) {
      const { zipUrl, pasteCode } = html5LocalContentRef.current;
      if (zipUrl || pasteCode.trim()) resetHtml5();
    }
  }, [values.placementAssets]);

  const renderSection = () => (
    <div className={styles.html5_section}>
      <WarningBar
        variant="info"
        compact
        containerClass={styles.info_banner}
        leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
        label="Some channels do not support third-party tags. Affected placements are flagged below. Tags must be served over HTTPS."
      />
      <div className={styles.html5_container}>
        <div className={styles.html5_upload_panel}>
          {html5InputMode === 'upload' ? (
            <div
              className={styles.html5_dropzone_area}
              style={
                html5ZipStatus === 'success'
                  ? { borderColor: '#22c55e', background: '#f0fdf4' }
                  : html5ZipStatus === 'error'
                  ? { borderColor: '#ef4444', background: '#fef2f2' }
                  : {}
              }
            >
              {html5ZipStatus === 'success' || html5ZipStatus === 'error' ? (
                <ZipUploadStatusCard
                  status={html5ZipStatus}
                  fileMeta={html5ZipFileMeta}
                  errorMessage={html5ZipError}
                  onReplace={replaceZip}
                />
              ) : (
                <div className={styles.html5_dropzone_area}>
                  <FilePickerDropzone
                    className={styles.html5_dropzone_fill}
                    handleFileSelect={files => {
                      void handleHtml5MainZipSelect(files);
                    }}
                    secondaryTitle={html5Uploading ? 'Uploading…' : 'Supports .zip only | Max 50 MB'}
                    acceptTypes=".zip,application/zip"
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              <textarea
                className={`${styles.html5_paste_area}${html5PasteError ? ` ${styles.input_error}` : ''}`}
                placeholder={HTML5_CODE_PLACEHOLDER}
                value={html5PasteCode}
                onChange={e => onHtml5PasteCodeChange(e.target.value)}
              />
              {html5PasteError ? (
                <Typography variant="caption-regular" color={carterColors['red-500']}>
                  {html5PasteError}
                </Typography>
              ) : (
                <WarningBar
                  variant="info"
                  compact
                  leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
                  label='Paste or write your HTML5 ad code. Must include var clickTag = "" for click tracking.'
                />
              )}
            </>
          )}
          <div className={styles.html5_upload_actions}>
            <Button
              label="Upload ZIP"
              variant={html5InputMode === 'upload' ? 'primary' : 'secondary'}
              onClick={() => switchHtml5Mode('upload')}
            />
            <Button
              label="Paste Code"
              variant={html5InputMode === 'paste' ? 'primary' : 'secondary'}
              onClick={() => switchHtml5Mode('paste')}
            />
          </div>
        </div>
        <BestPracticesAccordion items={UNIFIED_DISPLAY_HTML_BEST_PRACTICES} />
      </div>

      <div className={styles.size_url_field_container}>
        <Field label="Ad Size *" fullWidth>
          <CarterMultiSelect
            key={html5SizeSelectKey}
            freeSolo
            placeholder="Select or type a size (e.g. 300x250)"
            isOptionEqualToValue={(opt: string, val: string) => opt === val}
            value={(values.size ?? []) as string[]}
            options={[...placementSizes, ...extraSizes]}
            onChange={(_e: React.SyntheticEvent, selected: string[], reason: string) =>
              onHtml5SizeChange(selected, reason)
            }
            renderItem={(item: string) => <Typography>{item}</Typography>}
            chipProps={{ containerProps: { className: styles.chips_wrapper } }}
          />
          {errors.size ? (
            <Typography variant="caption-regular" color={carterColors['red-500']}>
              {typeof errors.size === 'string' ? errors.size : 'Ad Size is required'}
            </Typography>
          ) : (
            <Typography variant="body-regular" color={carterColors['text-500']}>
              Must match the dimensions declared in your bundle's HTML.
            </Typography>
          )}
        </Field>
      </div>

      <div className={styles.backup_field_container}>
        <div className={styles.backup_field_header_container}>
          <div className={styles.backup_field_header}>
            <Typography variant="body-regular">Backup Image</Typography>
            <Badge
              variant="secondary"
              label="Optional"
              customStyle={{
                name: '',
                styles: 'padding: 5px 8px; border-radius: 4px; font-size: 12px; font-weight: 500',
              }}
            />
          </div>
        </div>
        <FilePickerDropzone
          className={styles.dropzone_fill_height}
          uploadOnSelect
          handleFileSelect={handleBackupImageSelect}
          secondaryTitle="Supports .JPEG or .PNG formats"
          acceptTypes="image/*"
        />
        <Typography variant="body-regular" color={carterColors['text-500']}>
          Shown when HTML5 cannot execute in the DSP environment.
        </Typography>
        {html5BackupImageUrl && (
          <div className={styles.backup_image_preview}>
            <img src={html5BackupImageUrl} alt="Backup" className={styles.backup_image_thumb} />
            <button type="button" className={styles.backup_image_clear_btn} onClick={clearBackupImage}>
              <CloseIcon size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderDialog = () => (
    <Dialog open={html5ZipDialogOpen} onClose={closeHtml5ZipDialog} fullWidth maxWidth="sm">
      <div className={styles.html5_zip_dialog}>
        <div className={styles.html5_zip_dialog_header}>
          <div>
            <Typography variant="body-large-medium" color={carterColors['text-900']}>
              {html5InputMode === 'paste' ? 'Paste HTML5 code' : 'Upload HTML5 bundle'}
            </Typography>
            {html5ZipPlacementRef.current?.placement?.placementName && (
              <Typography variant="body-regular" color={carterColors['text-500']}>
                {html5ZipPlacementRef.current.placement.placementName}
              </Typography>
            )}
          </div>
          <button type="button" className={styles.html5_zip_dialog_close} onClick={closeHtml5ZipDialog}>
            <CloseIcon size={18} />
          </button>
        </div>
        <div className={styles.html5_zip_dialog_body}>
          {html5InputMode === 'paste' ? (
            <>
              <textarea
                className={`${styles.html5_paste_area}${html5DialogPasteError ? ` ${styles.input_error}` : ''}`}
                placeholder={HTML5_CODE_PLACEHOLDER}
                value={html5PlacementPasteCode}
                onChange={e => onHtml5DialogPasteCodeChange(e.target.value)}
                rows={8}
              />
              {html5DialogPasteError ? (
                <Typography variant="caption-regular" color={carterColors['red-500']}>
                  {html5DialogPasteError}
                </Typography>
              ) : (
                <WarningBar
                  variant="info"
                  compact
                  containerClass={styles.info_banner}
                  leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
                  label='Must include var clickTag = "" for click tracking.'
                />
              )}
            </>
          ) : (
            <div className={styles.html5_upload_panel}>
              <div
                className={styles.html5_dropzone_area}
                style={
                  html5ZipStatus === 'success'
                    ? { borderColor: '#22c55e', background: '#f0fdf4' }
                    : html5ZipStatus === 'error'
                    ? { borderColor: '#ef4444', background: '#fef2f2' }
                    : {}
                }
              >
                {html5DialogZipStatus === 'success' || html5DialogZipStatus === 'error' ? (
                  <ZipUploadStatusCard
                    status={html5DialogZipStatus}
                    fileMeta={html5DialogZipFileMeta}
                    errorMessage={html5DialogZipError}
                    onReplace={replaceDialogZip}
                  />
                ) : (
                  <FilePickerDropzone
                    handleFileSelect={files => {
                      void handleDialogZipSelect(files);
                    }}
                    loading={html5DialogZipUploading}
                    secondaryTitle={
                      html5DialogZipUploading ? 'Uploading…' : '.zip only · Max 50 MB · Must match declared dimensions'
                    }
                    acceptTypes=".zip,application/zip"
                  />
                )}{' '}
              </div>
              <WarningBar
                variant="info"
                compact
                containerClass={styles.info_banner}
                leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
                label='Bundle must declare var clickTag = "" for click tracking. All asset paths must be relative — no external CDN links.'
              />
            </div>
          )}
        </div>
        <div className={styles.html5_zip_dialog_footer}>
          <Button label="Cancel" size="small" variant="text-only" onClick={closeHtml5ZipDialog} />
          {html5InputMode === 'paste' ? (
            <Button
              label="Apply"
              size="small"
              disabled={!html5PlacementPasteCode.trim() || !!html5DialogPasteError}
              onClick={applyPasteCodeToSinglePlacement}
            />
          ) : (
            <Button
              label="Upload ZIP"
              size="small"
              disabled={!html5ZipStagedUrl || html5DialogZipUploading}
              onClick={() => {
                if (html5ZipStagedUrl) handleHtml5ZipUpload([html5ZipStagedUrl]);
              }}
            />
          )}
        </div>
      </div>
    </Dialog>
  );

  return {
    placementSizes,
    extraSizes,
    html5InputMode,
    html5PasteCode,
    onHtml5PasteCodeChange,
    switchHtml5Mode,
    html5ZipStatus,
    html5ZipFileMeta,
    html5ZipError,
    html5Uploading,
    html5SizeSelectKey,
    html5BackupImageUrl,
    html5ZipDialogOpen,
    html5ZipStagedUrl,
    setHtml5ZipStagedUrl,
    html5PlacementPasteCode,
    setHtml5PlacementPasteCode,
    applyPasteCodeToSinglePlacement,
    html5ZipPlacementRef,
    handleHtml5MainZipSelect,
    handleBackupImageSelect,
    clearBackupImage,
    replaceZip,
    handleHtml5ZipUpload,
    openHtml5ZipDialogForPlacement,
    closeHtml5ZipDialog,
    onHtml5SizeChange,
    onHtml5PlacementCheck,
    onHtml5ChannelToggle,
    resetHtml5,
    renderSection,
    renderDialog,
  };
}
