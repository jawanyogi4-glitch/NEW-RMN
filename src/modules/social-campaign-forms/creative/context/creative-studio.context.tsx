import React, { createContext, useContext, ReactNode } from 'react';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';

export interface CreativeStudioData {
  // Form values
  values: any;
  setFieldValue: (field: string, value: any) => void;
  
  // Media related
  assetUrl?: string;
  // Editing state
  setHasFieldEdited?: (edited: boolean) => void;
}

export interface CreativeStudioActions {
  setAssetUrl: (url: string) => void;
  
  // Placements
  onUpdateSelectedPlacement?: (placement: PlacementWithSelected, operation: 'add' | 'remove') => void;
  onUpdateBatchPlacements?: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
  
  // Templates handlers
  setStudioPreviews?: (previews: Array<{
    placementId: number;
    placementCode: string;
    placementName: string;
    html: string;
    aspectRatio?: string;
    placementGroupName: string;
  }> | ((prev: Array<{
    placementId: number;
    placementCode: string;
    placementName: string;
    html: string;
    aspectRatio?: string;
    placementGroupName: string;
  }>) => Array<{
    placementId: number;
    placementCode: string;
    placementName: string;
    html: string;
    aspectRatio?: string;
    placementGroupName: string;
  }>)) => void;
  setSelectedStudioPlacementId?: (id: number) => void;
  setMissingPlacementGroupsTemplates?: (groups: Array<{ channelName: string; logoUrl?: string; placements: Array<{ id: number; name: string }> }>) => void;
}

export interface CreativeStudioContextValue {
  // Grouped access (preferred)
  data?: CreativeStudioData & {
    socialPlacements?: any;
    selectedPlacementsDetailed: PlacementWithSelected[];
    // Creative configuration
    adType?: string;
    // Aspect ratios
    remainingAspectRatios?: string[];
    aspectRatiosInSelectedPlacements?: string[];
    // Common data
    allPlacements?: any[];
    channelLogoMap?: Map<string, string | undefined>;
    // Templates state
    missingPlacementGroupsTemplates?: Array<{ 
      channelName: string; 
      logoUrl?: string; 
      placements: Array<{ id: number; name: string }> 
    }>;
    studioPreviews?: Array<{
      placementId: number;
      placementCode: string;
      placementName: string;
      html: string;
      aspectRatio?: string;
      placementGroupName: string;
    }>;
    selectedStudioPlacementId?: number | null;
  };
  actions?: CreativeStudioActions;
}

const CreativeStudioContext = createContext<CreativeStudioContextValue | undefined>(undefined);

export interface CreativeStudioProviderProps {
  children: ReactNode;
  value: CreativeStudioContextValue;
}

export const CreativeStudioProvider: React.FC<CreativeStudioProviderProps> = ({ children, value }) => {
  return (
    <CreativeStudioContext.Provider value={value}>
      {children}
    </CreativeStudioContext.Provider>
  );
};

export const useCreativeStudioContext = (): CreativeStudioContextValue => {
  const context = useContext(CreativeStudioContext);
  if (context === undefined) {
    throw new Error('useCreativeStudioContext must be used within a CreativeStudioProvider');
  }
  return context;
};

export default CreativeStudioContext;
