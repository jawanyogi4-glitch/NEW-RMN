import { useState, useMemo, useEffect } from 'react';
import { UnifiedCreativeSize } from 'types';
import { getAvailableAspectRatios, getPlacementsForAspectRatio, getCurrentResolution } from '../utils/placement-utils';
import { filterCreativeSizesByAspectRatio, extractDspCodes, getAspectRatioStyle } from '../utils/aspect-ratio-utils';
import { PlacementObject } from '../types';


export interface UseAspectRatioManagerProps {
  unifiedCreativeSizes: UnifiedCreativeSize[];
  selectedCreativeSizes: string[];
  adType?: string;
  selectedPlacements: PlacementObject[];
  initialAspectRatio?: string;
}

export interface UseAspectRatioManagerReturn {
  selectedAspectRatio: string;
  setSelectedAspectRatio: (ratio: string) => void;
  availableAspectRatios: string[];
  creativeSizesForCurrentRatio: UnifiedCreativeSize[];
  placementsForCurrentRatio: PlacementObject[];
  currentResolution: string;
  dspCodesForCurrentRatio: string[];
  currentCreativeSize: UnifiedCreativeSize | undefined;
  containerStyle: ReturnType<typeof getAspectRatioStyle>;
}

export const useAspectRatioManager = ({
  unifiedCreativeSizes,
  selectedCreativeSizes,
  adType,
  selectedPlacements,
  initialAspectRatio = '1:1',
}: UseAspectRatioManagerProps): UseAspectRatioManagerReturn => {
  const [selectedAspectRatio, setSelectedAspectRatio] = useState(initialAspectRatio);

  const availableAspectRatios = useMemo(() => {
    return getAvailableAspectRatios(
      unifiedCreativeSizes,
      selectedCreativeSizes,
      adType,
      selectedPlacements
    );
  }, [unifiedCreativeSizes, selectedCreativeSizes, adType, selectedPlacements]);

  const creativeSizesForCurrentRatio = useMemo(() => {
    return filterCreativeSizesByAspectRatio(unifiedCreativeSizes, selectedAspectRatio, adType);
  }, [unifiedCreativeSizes, selectedAspectRatio, adType]);

  const placementsForCurrentRatio = useMemo(() => {
    return getPlacementsForAspectRatio(selectedPlacements, selectedAspectRatio);
  }, [selectedPlacements, selectedAspectRatio]);

  const currentResolution = useMemo(() => {
    return getCurrentResolution(creativeSizesForCurrentRatio, placementsForCurrentRatio);
  }, [creativeSizesForCurrentRatio, placementsForCurrentRatio]);

  const dspCodesForCurrentRatio = useMemo(() => {
    return extractDspCodes(creativeSizesForCurrentRatio);
  }, [creativeSizesForCurrentRatio]);

  const currentCreativeSize = useMemo(() => {
    return creativeSizesForCurrentRatio.find(size => size.aspectRatio === selectedAspectRatio);
  }, [creativeSizesForCurrentRatio, selectedAspectRatio]);

  const containerStyle = useMemo(() => {
    return getAspectRatioStyle(selectedAspectRatio, creativeSizesForCurrentRatio);
  }, [selectedAspectRatio, creativeSizesForCurrentRatio]);

  useEffect(() => {
    if (availableAspectRatios.length > 0 && !availableAspectRatios.includes(selectedAspectRatio)) {
      setSelectedAspectRatio(availableAspectRatios[0]);
    }
  }, [availableAspectRatios, selectedAspectRatio]);

  return {
    selectedAspectRatio,
    setSelectedAspectRatio,
    availableAspectRatios,
    creativeSizesForCurrentRatio,
    placementsForCurrentRatio,
    currentResolution,
    dspCodesForCurrentRatio,
    currentCreativeSize,
    containerStyle,
  };
};