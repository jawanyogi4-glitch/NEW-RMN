import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
import { Button, CarterMultiSelect, Typography, carterColors } from 'shyftlabs-dsl';
import { Info } from 'lucide-react';
import { Dialog } from '@/lib/material-ui';
import { CloseIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';
import {
  matchPlacementAdSize,
  resolvePlacementAdSize,
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
  type UnifiedPlacementWithChannelGroup,
} from '../helpers/unified-display-ad.helper';
import {
  detectAdSizesFromTagOrUrl,
  detectImageUrlsFromCode,
  HTML5_THIRD_PARTY_SUPPORTED_CHANNEL_CODES,
  UNIFIED_DISPLAY_BEST_PRACTICES,
} from '../helpers/unified-all-ad.helper';
import {
  applyExtraSizes,
  computeOrphanedPlacementRemoval,
  computeOrphanedSizeRemoval,
  computePlacementSizeAdditions,
  computePlacementSizes,
  parseSingleCustomSize,
  type ChannelToggleFn,
  type PlacementCheckFn,
} from '../helpers/unified-display-sizes.helper';
import BestPracticesAccordion from '../components/unified-creative-form/common/best-practices-accordion/best-practices-accordion.component';
import styles from '../components/unified-creative-form/unified-display-form/unified-display-form.module.scss';

export function useUnifiedThirdPartyDisplay(
  channelGroups: UnifiedDisplayChannelGroup[],
  onPlacementCheck: PlacementCheckFn,
  onChannelToggle: ChannelToggleFn,
) {
  const { values, setFieldValue, errors } = useFormikContext<UnifiedCreativeFormInput>();
  const hookChangingPlacementsRef = useRef(false);

  const placementSizes = useMemo(() => computePlacementSizes(channelGroups), [channelGroups]);

  const [thirdPartyTag, setThirdPartyTag] = useState('');
  const [thirdPartyTagError, setThirdPartyTagError] = useState('');
  const [placementDialogTagError, setPlacementDialogTagError] = useState('');
  const [extraSizes, setExtraSizes] = useState<string[]>([]);
  const [sizeSelectKey, setSizeSelectKey] = useState(0);
  const [placementDialogOpen, setPlacementDialogOpen] = useState(false);
  const [placementDialogTag, setPlacementDialogTag] = useState('');
  const placementDialogRef = useRef<UnifiedPlacementWithChannelGroup | null>(null);
  const thirdPartyEditInitialized = useRef(false);

  useEffect(() => {
    thirdPartyEditInitialized.current = false;
  }, [values.sourceId]);

  useEffect(() => {
    if (thirdPartyEditInitialized.current) return;
    const assets = Array.isArray(values.placementAssets) ? values.placementAssets : [];
    const first = assets.find(
      a => a?.assetUrl?.trim() && (a as { assetType?: string }).assetType === EnumDisplayAssetType.ThirdPartyTag,
    );
    if (!first?.assetUrl?.trim()) return;
    setThirdPartyTag(first.assetUrl.trim());
    thirdPartyEditInitialized.current = true;
  }, [values.placementAssets]);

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

  const addPlacementSizesToSelection = (placement: UnifiedDisplayPlacementEntry) => {
    const { extraToAdd, toSelect } = computePlacementSizeAdditions(
      placement,
      placementSizes,
      (values.size ?? []) as string[],
    );
    if (extraToAdd.length > 0) setExtraSizes(prev => applyExtraSizes(extraToAdd, placementSizes, prev));
    if (toSelect.length > 0) setFieldValue('size', [...((values.size ?? []) as string[]), ...toSelect]);
  };

  const applyTagToMatchingPlacements = (sizes: string[], tag: string, basePlacements?: UnifiedPlacementAssetFormRow[]) => {
    const assetUrl = tag.trim();
    if (!assetUrl || sizes.length === 0) return;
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
        if (idx >= 0) {
          current[idx] = {
            ...current[idx],
            assetUrl,
            assetType: EnumDisplayAssetType.ThirdPartyTag,
            isPlacementChecked: true,
            creativeSize: matchedSize,
          };
        } else {
          current.push({
            placementId,
            assetUrl,
            assetType: EnumDisplayAssetType.ThirdPartyTag,
            isPlacementChecked: true,
            creativeSize: matchedSize,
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

  const applyThirdPartyUrlToPlacement = (
    placement: UnifiedDisplayPlacementEntry,
    current: UnifiedPlacementAssetFormRow[],
    tag: string,
  ) => {
    const assetUrl = tag.trim();
    if (!assetUrl) return;
    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);
    const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
    const currentSizes = (values.size ?? []) as string[];
    const creativeSize =
      matchPlacementAdSize(placement, currentSizes) ??
      resolvePlacementAdSize(placement) ??
      currentSizes[0] ??
      undefined;
    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        assetUrl,
        assetType: EnumDisplayAssetType.ThirdPartyTag,
        isPlacementChecked: true,
        ...(creativeSize ? { creativeSize } : {}),
      };
    } else {
      current.push({
        placementId,
        assetUrl,
        assetType: EnumDisplayAssetType.ThirdPartyTag,
        isPlacementChecked: true,
        ...(creativeSize ? { creativeSize } : {}),
        ...placementNameFieldsForApi(placement),
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }
  };

  const onTagChange = (val: string) => {
    setThirdPartyTag(val);
    setExtraSizes([]);
    setFieldValue('size', []);
    hookChangingPlacementsRef.current = true;
    setFieldValue('placementAssets', []);
    setSizeSelectKey(k => k + 1);
    if (!val.trim()) {
      setThirdPartyTagError('');
      setFieldValue('thirdPartyTagError', ' ');
      return;
    }
    const trimmed = val.trim();
    const isHttpsUrl = /^https?:\/\//i.test(trimmed);
    const isVendorTag = trimmed.startsWith('<');
    let tagError = '';
    if (!isHttpsUrl && !isVendorTag) {
      tagError = 'Must be an HTTPS URL or a valid vendor tag (e.g. <ins …>).';
    } else {
      const detectedCheck = detectAdSizesFromTagOrUrl(trimmed);
      const images = isVendorTag ? detectImageUrlsFromCode(trimmed) : ['placeholder'];
      const missing: string[] = [];
      if (detectedCheck.length === 0) missing.push('an ad size');
      if (images.length === 0) missing.push('an image or asset URL');
      tagError = missing.length > 0 ? `Could not detect ${missing.join(' and ')} in the tag.` : '';
    }
    setThirdPartyTagError(tagError);
    setFieldValue('thirdPartyTagError', tagError || null);
    if (tagError) return;
    const detected = detectAdSizesFromTagOrUrl(val);
    setExtraSizes(detected.filter(s => !placementSizes.includes(s)));
    setFieldValue('size', detected);
    applyTagToMatchingPlacements(detected, val, []);
  };

  const onThirdPartySizeChange = (selected: string[], reason: string) => {
    const currentSizes = (values.size ?? []) as string[];
    if (reason === 'createOption') {
      const newItems = selected.filter(s => !currentSizes.includes(s));
      const typed = parseSingleCustomSize(newItems[0] ?? '');
      if (typed) {
        const next = currentSizes.concat(typed);
        setFieldValue('size', next);
        if (!placementSizes.includes(typed)) setExtraSizes(prev => (prev.includes(typed) ? prev : [...prev, typed]));
        setSizeSelectKey(k => k + 1);
        applyTagToMatchingPlacements(next, thirdPartyTag);
      }
    } else {
      setFieldValue('size', selected);
      const currentAssets = (values.placementAssets ?? []) as UnifiedPlacementAssetFormRow[];
      const orphaned = computeOrphanedPlacementRemoval(selected, channelGroups, currentAssets);
      const base = orphaned ?? currentAssets;
      if (thirdPartyTag.trim() && selected.length > 0) {
        applyTagToMatchingPlacements(selected, thirdPartyTag, base);
      } else if (orphaned) {
        hookChangingPlacementsRef.current = true;
        setFieldValue('placementAssets', orphaned);
      }
    }
  };

  const onThirdPartyPlacementCheck = (placement: UnifiedDisplayPlacementEntry, checked?: boolean) => {
    if (!checked) {
      removeOrphanedSizes([String(placement.placementId)]);
      onPlacementCheck(placement, checked);
      return;
    }
    if (thirdPartyTag.trim()) {
      const currentSizes = (values.size ?? []) as string[];
      const matchedSize = matchPlacementAdSize(placement, currentSizes);
      if (matchedSize) {
        const current: UnifiedPlacementAssetFormRow[] = [...(values.placementAssets ?? [])];
        applyThirdPartyUrlToPlacement(placement, current, thirdPartyTag);
        hookChangingPlacementsRef.current = true;
        setFieldValue('placementAssets', current);
        return;
      }
    }
    onPlacementCheck(placement, checked);
  };

  const onThirdPartyChannelToggle = (channelCode: string, checked?: boolean) => {
    if (!checked) {
      const group = channelGroups.find(g => g.channelCode === channelCode);
      if (group) removeOrphanedSizes(group.placements.map(p => String(p.placementId)));
      onChannelToggle(channelCode, checked);
      return;
    }
    if (thirdPartyTag.trim()) {
      const group = channelGroups.find(g => g.channelCode === channelCode);
      if (group) {
        const currentSizes = (values.size ?? []) as string[];
        const current: UnifiedPlacementAssetFormRow[] = [...(values.placementAssets ?? [])];
        let appliedToAny = false;
        group.placements.forEach(p => {
          const matchedSize = matchPlacementAdSize(p, currentSizes);
          if (matchedSize) {
            applyThirdPartyUrlToPlacement(p, current, thirdPartyTag);
            appliedToAny = true;
          }
        });
        if (appliedToAny) {
          hookChangingPlacementsRef.current = true;
          setFieldValue('placementAssets', current);
        }
      }
    }
    onChannelToggle(channelCode, checked);
  };

  const openPlacementDialog = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    placementDialogRef.current = { channelGroup: group, placement };
    setPlacementDialogTag('');
    setPlacementDialogOpen(true);
  };

  const onPlacementDialogTagChange = (val: string) => {
    setPlacementDialogTag(val);
    if (!val.trim()) { setPlacementDialogTagError(''); return; }
    const trimmed = val.trim();
    const isHttpsUrl = /^https?:\/\//i.test(trimmed);
    const isVendorTag = trimmed.startsWith('<');
    if (!isHttpsUrl && !isVendorTag) {
      setPlacementDialogTagError('Must be an HTTPS URL or a valid vendor tag (e.g. <ins …>).');
    } else {
      const detected = detectAdSizesFromTagOrUrl(trimmed);
      const images = isVendorTag ? detectImageUrlsFromCode(trimmed) : ['placeholder'];
      const missing: string[] = [];
      if (detected.length === 0) missing.push('an ad size');
      if (images.length === 0) missing.push('an image or asset URL');
      setPlacementDialogTagError(missing.length > 0 ? `Could not detect ${missing.join(' and ')} in the tag.` : '');
    }
  };

  const closePlacementDialog = () => {
    setPlacementDialogOpen(false);
    setPlacementDialogTag('');
    setPlacementDialogTagError('');
    placementDialogRef.current = null;
  };

  const applyTagToSinglePlacement = () => {
    const placement = placementDialogRef.current?.placement;
    if (!placement || !placementDialogTag.trim()) return;
    const current: UnifiedPlacementAssetFormRow[] = [...(values.placementAssets ?? [])];
    applyThirdPartyUrlToPlacement(placement, current, placementDialogTag);
    hookChangingPlacementsRef.current = true;
    setFieldValue('placementAssets', current);
    addPlacementSizesToSelection(placement);
    closePlacementDialog();
  };

  const resetThirdParty = () => {
    setThirdPartyTag('');
    setThirdPartyTagError('');
    setFieldValue('thirdPartyTagError', ' ');
    setExtraSizes([]);
    setSizeSelectKey(k => k + 1);
  };

  const thirdPartyLocalContentRef = useRef({ tag: thirdPartyTag });
  thirdPartyLocalContentRef.current = { tag: thirdPartyTag };
  useEffect(() => {
    if (hookChangingPlacementsRef.current) {
      hookChangingPlacementsRef.current = false;
      return;
    }
    if (
      !values.placementAssets?.length &&
      (!values.displayCreativeMode || values.displayCreativeMode === 'third-party') &&
      thirdPartyLocalContentRef.current.tag.trim()
    ) {
      resetThirdParty();
    }
  }, [values.placementAssets]);

  const renderSection = () => (
    <div className={styles.third_party_section}>
      <WarningBar
        variant="info"
        compact
        containerClass={styles.info_banner}
        leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
        label="Some channels do not support third-party tags. Affected placements are flagged below. Tags must be served over HTTPS."
      />
      <div className={styles.third_party_container}>
        <div className={styles.third_party_content_container}>
          <Field label="Asset URL *" fullWidth errorMessage={thirdPartyTagError}>
            <textarea
              className={`${styles.third_party_tag_area}${thirdPartyTagError ? ` ${styles.input_error}` : ''}`}
              placeholder="Paste a URL or vendor tag snippet (e.g. DCM <ins> tag)"
              value={thirdPartyTag}
              rows={4}
              onChange={e => onTagChange(e.target.value)}
            />
            {!thirdPartyTagError && (
              <Typography variant="body-regular" color={carterColors['text-500']}>
                HTTPS URL or a vendor tag (DoubleClick, etc.). Must be served over HTTPS.
              </Typography>
            )}
          </Field>
          <Field label="Ad Size *" fullWidth>
            <CarterMultiSelect
              key={sizeSelectKey}
              freeSolo
              placeholder="Select or type a size (e.g. 300x250)"
              isOptionEqualToValue={(opt: string, val: string) => opt === val}
              value={(values.size ?? []) as string[]}
              options={[...placementSizes, ...extraSizes]}
              onChange={(_e: React.SyntheticEvent, selected: string[], reason: string) =>
                onThirdPartySizeChange(selected, reason)
              }
              renderItem={(item: string) => <Typography>{item}</Typography>}
              chipProps={{ containerProps: { className: styles.chips_wrapper } }}
            />
            {errors.size ? (
              <Typography variant="caption-regular" color={carterColors['red-500']}>
                {typeof errors.size === 'string' ? errors.size : 'Ad Size is required'}
              </Typography>
            ) : (
              <Typography variant="body-regular" color={carterColors['text-500']} lineHeight="24px">
                We display accepted sizes — you confirm as we don't validate the URL ourselves.
              </Typography>
            )}
          </Field>
        </div>
        <BestPracticesAccordion items={UNIFIED_DISPLAY_BEST_PRACTICES} />
      </div>
    </div>
  );

  const renderDialog = () => (
    <Dialog open={placementDialogOpen} onClose={closePlacementDialog} fullWidth maxWidth="sm">
      <div className={styles.html5_zip_dialog}>
        <div className={styles.html5_zip_dialog_header}>
          <div>
            <Typography variant="body-large-medium" color={carterColors['text-900']}>
              Set tag / URL for placement
            </Typography>
            {placementDialogRef.current?.placement?.placementName && (
              <Typography variant="body-regular" color={carterColors['text-500']}>
                {placementDialogRef.current.placement.placementName}
              </Typography>
            )}
          </div>
          <button type="button" className={styles.html5_zip_dialog_close} onClick={closePlacementDialog}>
            <CloseIcon size={18} />
          </button>
        </div>
        <div className={styles.html5_zip_dialog_body}>
          <textarea
            className={`${styles.third_party_tag_area}${placementDialogTagError ? ` ${styles.input_error}` : ''}`}
            placeholder="Paste a URL or vendor tag snippet (e.g. DCM <ins> tag)"
            value={placementDialogTag}
            rows={5}
            onChange={e => onPlacementDialogTagChange(e.target.value)}
          />
          {placementDialogTagError ? (
            <Typography variant="caption-regular" color={carterColors['red-500']}>
              {placementDialogTagError}
            </Typography>
          ) : (
            <WarningBar
              variant="info"
              compact
              containerClass={styles.info_banner}
              leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
              label="Tags must be served over HTTPS. This will apply only to this placement."
            />
          )}
        </div>
        <div className={styles.html5_zip_dialog_footer}>
          <Button label="Cancel" size="small" variant="text-only" onClick={closePlacementDialog} />
          <Button
            label="Apply"
            size="small"
            disabled={!placementDialogTag.trim() || !!placementDialogTagError}
            onClick={applyTagToSinglePlacement}
          />
        </div>
      </div>
    </Dialog>
  );

  return {
    placementSizes,
    extraSizes,
    thirdPartyTag,
    sizeSelectKey,
    onTagChange,
    onThirdPartySizeChange,
    onThirdPartyPlacementCheck,
    onThirdPartyChannelToggle,
    resetThirdParty,
    placementDialogOpen,
    placementDialogTag,
    setPlacementDialogTag,
    placementDialogRef,
    openPlacementDialog,
    closePlacementDialog,
    applyTagToSinglePlacement,
    renderSection,
    renderDialog,
  };
}
