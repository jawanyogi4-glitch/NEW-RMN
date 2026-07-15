import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
// eslint-disable-next-line max-len
import { getChannelPlacements } from '@/modules/social-campaign-forms/ad-item/components/unified-ad-item-form/forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-form/unified-placement-form/available-placements/available-placements.component';
import { showAlert } from '@/redux/actions';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { associateExistingImagesWithPlacements, normalizeAssetUrl } from '../helpers/creative-studio.helper';

interface UsePlacementManagerProps {
  isEditMode: boolean;
  values: any;
  socialPlacements: any;
  allPlacements: any[];
  setFieldValue: (field: string, value: any) => void;
}

const toIdSet = (ids: any): Set<string> => {
  if (!Array.isArray(ids)) return new Set();
  return new Set(ids.map((id: any) => String(id)));
};

export const usePlacementManager = ({
  isEditMode,
  values,
  socialPlacements,
  allPlacements,
  setFieldValue,
}: UsePlacementManagerProps) => {
  const [selectedPlacementsDetailed, setSelectedPlacementsDetailed] = useState<PlacementWithSelected[]>([]);
  const placementsInitializedRef = useRef(false);

  const allChannelPlacements = useMemo(() => {
    if (!socialPlacements?.channels) return [];
    return socialPlacements.channels.flatMap((channel: any) => getChannelPlacements(channel));
  }, [socialPlacements?.channels]);

  const generatePlacementsIds = useMemo(() => toIdSet(values?.generatePlacements), [values?.generatePlacements]);

  const initializePlacements = useCallback(() => {
    if (placementsInitializedRef.current) return;

    if (isEditMode) {
      const placementAssets = Array.isArray(values?.placementAsset) ? values.placementAsset : [];
      if (socialPlacements?.channels) {
        const fallbackIds = new Set(placementAssets.map((asset: any) => String(asset.placement_id)));
        const checkedPlacementIds = generatePlacementsIds.size > 0 ? generatePlacementsIds : fallbackIds;
        const checkedPlacements = allChannelPlacements.filter((p: any) =>
          checkedPlacementIds.has(String(p.placementId)),
        );

        setSelectedPlacementsDetailed(checkedPlacements);
        if (!Array.isArray((values as any)?.generatePlacements) || (values as any).generatePlacements.length === 0) {
          setFieldValue(
            'generatePlacements',
            checkedPlacements.map((p: any) => p.placementId),
          );
        }
        placementsInitializedRef.current = true;
      }
    } else {
      // In create mode, start with no placements selected
      setSelectedPlacementsDetailed([]);
      setFieldValue('generatePlacements', []);
      placementsInitializedRef.current = true;
    }
  }, [
    isEditMode,
    values?.placementAsset,
    socialPlacements?.channels,
    setFieldValue,
    values,
    generatePlacementsIds,
    allChannelPlacements,
  ]);

  useEffect(() => {
    initializePlacements();
  }, [initializePlacements]);

  // Keep selected placements in sync with form state.
  // This prevents removed placements (from Ad Item step) from lingering in Creative upload.
  useEffect(() => {
    if (!placementsInitializedRef.current) return;
    if (!socialPlacements?.channels) return;

    const ids = generatePlacementsIds;
    if (ids.size === 0) {
      // If none selected, reflect that in UI
      if (selectedPlacementsDetailed.length !== 0) {
        setSelectedPlacementsDetailed([]);
      }
      return;
    }

    const nextSelected = allChannelPlacements.filter((p: any) => ids.has(String(p.placementId)));
    // Avoid re-renders if same set
    const currentIds = new Set(selectedPlacementsDetailed.map(p => String(p.placementId)));
    const nextIds = new Set(nextSelected.map((p: any) => String(p.placementId)));
    const same = currentIds.size === nextIds.size && Array.from(currentIds).every(id => nextIds.has(id));
    if (!same) {
      setSelectedPlacementsDetailed(nextSelected);
    }
  }, [generatePlacementsIds, socialPlacements?.channels, allChannelPlacements]);

  const removePlacementAssets = useCallback(
    (idsToRemove: Array<string | number>) => {
      const removeSet = new Set(idsToRemove.map(String));
      const current = Array.isArray(values?.placementAsset) ? values.placementAsset : [];
      if (current.length === 0) return;
      const next = current.filter((a: any) => !removeSet.has(String(a?.placement_id)));
      if (next.length !== current.length) {
        setFieldValue('placementAsset', next);
      }
    },
    [setFieldValue, values?.placementAsset],
  );

  // Handle updating a single placement
  const handleUpdateSelectedPlacement = async (placement: PlacementWithSelected, operation: 'add' | 'remove') => {
    if (operation === 'add') {
      if (selectedPlacementsDetailed.some(p => p.placementId === placement.placementId)) return;

      const updated = [...selectedPlacementsDetailed, placement];
      setSelectedPlacementsDetailed(updated);
      setFieldValue(
        'generatePlacements',
        updated.map(p => p.placementId),
      );

      const currentAssetUrls = normalizeAssetUrl(values?.assetUrl);
      if (currentAssetUrls.length > 0 && allPlacements.length > 0) {
        try {
          const updatedPlacementAssets = await associateExistingImagesWithPlacements(
            [placement],
            currentAssetUrls,
            Array.isArray(values?.placementAsset) ? values.placementAsset : [],
            allPlacements,
          );
          setFieldValue('placementAsset', updatedPlacementAssets);
        } catch (error) {
          showAlert({ title: `Error associating images with placement:${error}`, variant: 'danger' });
        }
      }
    } else {
      const updated = selectedPlacementsDetailed.filter(p => p.placementId !== placement.placementId);
      setSelectedPlacementsDetailed(updated);
      setFieldValue(
        'generatePlacements',
        updated.map(p => p.placementId),
      );
      removePlacementAssets([placement.placementId]);
    }
  };

  // Handle updating multiple placements
  const handleUpdateBatchPlacements = async (placements: PlacementWithSelected[], operation: 'add' | 'remove') => {
    if (operation === 'add') {
      const newOnes = placements.filter(p => !selectedPlacementsDetailed.some(ep => ep.placementId === p.placementId));
      const updated = [...selectedPlacementsDetailed, ...newOnes];
      setSelectedPlacementsDetailed(updated);
      setFieldValue(
        'generatePlacements',
        updated.map(p => p.placementId),
      );

      const currentAssetUrls = normalizeAssetUrl(values?.assetUrl);
      if (newOnes.length > 0 && currentAssetUrls.length > 0 && allPlacements.length > 0) {
        try {
          const updatedPlacementAssets = await associateExistingImagesWithPlacements(
            newOnes,
            currentAssetUrls,
            Array.isArray(values?.placementAsset) ? values.placementAsset : [],
            allPlacements,
          );
          setFieldValue('placementAsset', updatedPlacementAssets);
        } catch (error) {
          console.error('Error associating images with placements:', error);
        }
      }
    } else {
      const ids = placements.map(p => p.placementId);
      const updated = selectedPlacementsDetailed.filter(p => !ids.includes(p.placementId));
      setSelectedPlacementsDetailed(updated);
      setFieldValue(
        'generatePlacements',
        updated.map(p => p.placementId),
      );
      removePlacementAssets(ids);
    }
  };

  return {
    selectedPlacementsDetailed,
    handleUpdateSelectedPlacement,
    handleUpdateBatchPlacements,
  };
};
