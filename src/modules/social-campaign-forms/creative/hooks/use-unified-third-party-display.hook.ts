import { useMemo, useRef, useState } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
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
import { detectAdSizesFromTagOrUrl } from '../helpers/unified-all-ad.helper';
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

export function useUnifiedThirdPartyDisplay(
  channelGroups: UnifiedDisplayChannelGroup[],
  onPlacementCheck: PlacementCheckFn,
  onChannelToggle: ChannelToggleFn,
) {
  const { values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();

  const placementSizes = useMemo(() => computePlacementSizes(channelGroups), [channelGroups]);

  const [thirdPartyTag, setThirdPartyTag] = useState('');
  const [extraSizes, setExtraSizes] = useState<string[]>([]);
  const [sizeSelectKey, setSizeSelectKey] = useState(0);
  const [placementDialogOpen, setPlacementDialogOpen] = useState(false);
  const [placementDialogTag, setPlacementDialogTag] = useState('');
  const placementDialogRef = useRef<UnifiedPlacementWithChannelGroup | null>(null);

  const addExtraSizes = (detected: string[]) => {
    setExtraSizes(prev => applyExtraSizes(detected, placementSizes, prev));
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

  const applyTagToMatchingPlacements = (sizes: string[], tag: string) => {
    const assetUrl = tag.trim();
    if (!assetUrl || sizes.length === 0) return;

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

    if (changed) setFieldValue('placementAssets', current);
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
    const detected = detectAdSizesFromTagOrUrl(val);
    addExtraSizes(detected);
    const merged = mergeDetectedSizes(detected, (values.size ?? []) as string[]);
    setFieldValue('size', merged);
    applyTagToMatchingPlacements(merged, val);
  };

  const onThirdPartySizeChange = (selected: string[], reason: string) => {
    const currentSizes = (values.size ?? []) as string[];
    if (reason === 'createOption') {
      const newItems = selected.filter(s => !currentSizes.includes(s));
      const typed = parseSingleCustomSize(newItems[0] ?? '');
      if (typed) {
        const next = currentSizes.concat(typed);
        setFieldValue('size', next);
        if (!placementSizes.includes(typed)) {
          setExtraSizes(prev => (prev.includes(typed) ? prev : [...prev, typed]));
        }
        setSizeSelectKey(k => k + 1);
        applyTagToMatchingPlacements(next, thirdPartyTag);
      }
    } else {
      setFieldValue('size', selected);
      applyTagToMatchingPlacements(selected, thirdPartyTag);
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
        if (appliedToAny) setFieldValue('placementAssets', current);
      }
    }
    onChannelToggle(channelCode, checked);
  };

  const openPlacementDialog = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g =>
        g.placements.some(p => String(p.placementId) === String(placement.placementId)),
      ) ?? null;
    placementDialogRef.current = { channelGroup: group, placement };
    setPlacementDialogTag('');
    setPlacementDialogOpen(true);
  };

  const closePlacementDialog = () => {
    setPlacementDialogOpen(false);
    setPlacementDialogTag('');
    placementDialogRef.current = null;
  };

  const applyTagToSinglePlacement = () => {
    const placement = placementDialogRef.current?.placement;
    if (!placement || !placementDialogTag.trim()) return;
    const current: UnifiedPlacementAssetFormRow[] = [...(values.placementAssets ?? [])];
    applyThirdPartyUrlToPlacement(placement, current, placementDialogTag);
    setFieldValue('placementAssets', current);
    addPlacementSizesToSelection(placement);
    closePlacementDialog();
  };

  const resetThirdParty = () => {
    setThirdPartyTag('');
    setExtraSizes([]);
    setSizeSelectKey(k => k + 1);
  };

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
  };
}
