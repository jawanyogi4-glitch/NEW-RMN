import { useMemo, useRef, useState } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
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
import { detectAdSizesFromTagOrUrl, extractAdSizesFromZip } from '../helpers/unified-all-ad.helper';
import {
  applyExtraSizes,
  computeOrphanedSizeRemoval,
  computePlacementSizeAdditions,
  computePlacementSizes,
  mergeDetectedSizes,
  parseSingleCustomSize,
  type ChannelToggleFn,
  type PlacementCheckFn,
} from '../helpers/unified-display-sizes.helper';

export function useUnifiedHtml5Display(
  channelGroups: UnifiedDisplayChannelGroup[],
  onPlacementCheck: PlacementCheckFn,
  onChannelToggle: ChannelToggleFn,
) {
  const { values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();

  const placementSizes = useMemo(() => computePlacementSizes(channelGroups), [channelGroups]);

  const [html5InputMode, setHtml5InputMode] = useState<'upload' | 'paste'>('upload');
  const [html5PasteCode, setHtml5PasteCode] = useState('');
  const [html5ZipUrl, setHtml5ZipUrl] = useState<string | null>(null);
  const [html5BackupImageUrl, setHtml5BackupImageUrl] = useState<string | null>(null);
  const [html5ZipStatus, setHtml5ZipStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [html5ZipFileMeta, setHtml5ZipFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [html5ZipError, setHtml5ZipError] = useState('');
  const [html5Uploading, setHtml5Uploading] = useState(false);
  const [extraSizes, setExtraSizes] = useState<string[]>([]);
  const [html5SizeSelectKey, setHtml5SizeSelectKey] = useState(0);
  const [html5ZipDialogOpen, setHtml5ZipDialogOpen] = useState(false);
  const [html5ZipStagedUrl, setHtml5ZipStagedUrl] = useState<string | null>(null);
  const [html5PlacementPasteCode, setHtml5PlacementPasteCode] = useState('');
  const html5ZipPlacementRef = useRef<UnifiedPlacementWithChannelGroup | null>(null);

  const currentAssetType = html5InputMode === 'paste' ? EnumDisplayAssetType.HtmlCode : EnumDisplayAssetType.HtmlZip;

  const addExtraSizes = (detected: string[]) => {
    setExtraSizes(prev => applyExtraSizes(detected, placementSizes, prev));
  };

  const addPlacementSizesToSelection = (placement: UnifiedDisplayPlacementEntry) => {
    const { extraToAdd, toSelect } = computePlacementSizeAdditions(
      placement,
      placementSizes,
      (values.size ?? []) as string[],
    );
    if (extraToAdd.length > 0) {
      setExtraSizes(prev => applyExtraSizes(extraToAdd, placementSizes, prev));
    }
    if (toSelect.length > 0) {
      setFieldValue('size', [...((values.size ?? []) as string[]), ...toSelect]);
    }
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

  const applyAssetToMatchingPlacements = (sizes: string[], assetUrl: string, backupUrl: string | null) => {
    const trimmed = assetUrl.trim();
    if (!trimmed || sizes.length === 0) return;

    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];

    let changed = false;
    channelGroups.forEach(group => {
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

    if (changed) setFieldValue('placementAssets', current);
  };

  const getActiveAssetSource = () => (html5InputMode === 'paste' ? html5PasteCode.trim() : html5ZipUrl ?? '');

  const onHtml5PasteCodeChange = (code: string) => {
    setHtml5PasteCode(code);
    if (!code.trim()) return;
    const detected = detectAdSizesFromTagOrUrl(code);
    addExtraSizes(detected);
    const merged = mergeDetectedSizes(detected, (values.size ?? []) as string[]);
    setFieldValue('size', merged);
    applyAssetToMatchingPlacements(merged, code, null);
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
        if (!placementSizes.includes(typed)) {
          setExtraSizes(prev => (prev.includes(typed) ? prev : [...prev, typed]));
        }
        setHtml5SizeSelectKey(k => k + 1);
        if (activeSource) applyAssetToMatchingPlacements(next, activeSource, html5BackupImageUrl);
      }
    } else {
      setFieldValue('size', selected);
      if (activeSource) applyAssetToMatchingPlacements(selected, activeSource, html5BackupImageUrl);
    }
  };

  const handleHtml5MainZipSelect = async (files: FileList) => {
    const file = files[0];
    if (!file) return;

    setHtml5ZipFileMeta({ name: file.name, size: file.size });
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
    if (current.length > 0) setFieldValue('placementAssets', current);
  };

  const clearBackupImage = () => {
    setHtml5BackupImageUrl(null);
    const current = Array.isArray(values.placementAssets)
      ? values.placementAssets.map(row => ({ ...row, backupImageUrl: undefined }))
      : [];
    if (current.length > 0) setFieldValue('placementAssets', current);
  };

  const replaceZip = () => {
    setHtml5ZipStatus('idle');
    setHtml5ZipFileMeta(null);
    setHtml5ZipError('');
    setHtml5ZipUrl(null);
    setExtraSizes([]);
    setFieldValue('size', []);
    setFieldValue('placementAssets', []);
  };

  const openHtml5ZipDialogForPlacement = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    html5ZipPlacementRef.current = { channelGroup: group, placement };
    setHtml5ZipDialogOpen(true);
  };

  const closeHtml5ZipDialog = () => {
    setHtml5ZipDialogOpen(false);
    setHtml5ZipStagedUrl(null);
    setHtml5PlacementPasteCode('');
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
      current[idx] = {
        ...current[idx],
        placementId,
        assetUrl,
        assetType,
        isPlacementChecked: true,
        ...nameFields,
      };
    } else {
      current.push({
        placementId,
        assetUrl,
        assetType,
        isPlacementChecked: true,
        ...nameFields,
      });
    }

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

  const switchHtml5Mode = (mode: 'upload' | 'paste') => {
    if (mode === html5InputMode) return;
    setHtml5InputMode(mode);
    setHtml5PasteCode('');
    setHtml5ZipUrl(null);
    setHtml5ZipStatus('idle');
    setHtml5ZipFileMeta(null);
    setHtml5ZipError('');
    setExtraSizes([]);
    setHtml5SizeSelectKey(k => k + 1);
    setFieldValue('size', []);
    setFieldValue('placementAssets', []);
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
  };
}
