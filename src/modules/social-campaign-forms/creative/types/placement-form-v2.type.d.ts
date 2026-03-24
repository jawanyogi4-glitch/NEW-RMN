import { UnifiedCreativeFormInput } from '../../helpers/creative-form-type';
import { ChannelData, PlacementWithSelected } from '../../ad-item/helper/placement.types';

export interface PlacementAssetItem {
  placement_id: string | number;
  asset_url: string;
  aspect_ratio?: string;
  dimensions?: string;
  templateId?: string;
  templateVariables?: Record<string, string>;
  creativeStudioTemplateId?: string;
}

export interface CreativeAsset {
  id: string;
  url: string;
}

export interface FormValues extends Omit<UnifiedCreativeFormInput, 'assetUrl'> {
  placementAsset?: PlacementAssetItem[];
  assetUrl?: string | string[];
  assetUrlByAdType?: Record<string, string | string[]>;
  placementAssetByAdType?: Record<string, PlacementAssetItem[]>;
  lastUpdated?: number;
}

export interface EditPlacementModalProps {
  open: boolean;
  onClose: () => void;
  data: {
    placement: PlacementWithSelected | null;
    currentImage?: string;
    availableImages?: string[];
  };
  actions: {
    onImageSelect: (imageUrl: string) => void;
    onApplyChanges: (imageUrl: string) => void;
    onUpdateFormikValues?: <T = unknown>(field: string, value: T) => void;
  };
}

export interface MissingPlacementGroup {
  channelName: string;
  logoUrl?: string;
  placements: Array<{ id: number; name: string }>;
}

export interface IUnifiedPlacementFormV2 {
  data: {
    selectedPlacements?: PlacementWithSelected[];
    channels: ChannelData[];
    disableUnselected?: boolean;
    forceSelected?: boolean;
    missingPlacementGroups?: MissingPlacementGroup[];
    remainingAspectRatios?: string[];
    adType?: string;
    unifiedCreativeSizes?: unknown[];
    selectedCreativeSizes?: string[];
    availableImages?: string[];
    aspectRatioToUrls?: Record<string, string[]>;
    isTemplateMode?: boolean;
    latestPlacementAssetsRef?: React.MutableRefObject<PlacementAssetItem[]>;
  };
  actions: {
    updateSelectedPlacement: (placement: PlacementWithSelected, operation: 'add' | 'remove') => void;
    updateBatchPlacements: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
    showPreviewForPlacement?: (placement: PlacementWithSelected) => boolean;
    onPlacementClick?: (placement: PlacementWithSelected) => void;
  };
}