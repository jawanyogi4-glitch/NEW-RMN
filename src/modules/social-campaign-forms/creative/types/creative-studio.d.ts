import { PlacementWithSelected, ChannelData } from '../../ad-item/helper/placement.types';
import { UnifiedCreativeFormInput } from '../../helpers/creative-form-type';

export interface MissingPlacementItem {
  id?: number;
  name: string;
}

export interface MissingChannelGroup {
  channelName: string;
  logoUrl?: string;
  placements: MissingPlacementItem[];
}

export interface MissingPlacementsNoticeProps {
  groups: MissingChannelGroup[];
}

export interface StudioPreviewItem {
  placementId: number;
  placementCode: string;
  placementName: string;
  html: string;
  aspectRatio?: string;
  placementGroupName: string;
}

export interface PlacementAssetItem {
  placement_id: string | number;
  asset_url: string;
  aspect_ratio?: string;
  dimensions?: string;
  templateId?: string;
  templateVariables?: Record<string, string>;
  creativeStudioTemplateId?: string;
}

export interface MissingPlacementGroup {
  channelName: string;
  logoUrl?: string;
  placements: Array<{ id: number; name: string }>;
}

export interface ChannelWithLogo {
  channelName?: string;
  name?: string;
  logoUrl?: string;
  channelLogo?: string;
  iconUrl?: string;
  logo?: string;
}

export interface FormValues extends Omit<UnifiedCreativeFormInput, 'assetUrl'> {
  placementAsset?: PlacementAssetItem[];
  assetUrl?: string | string[];
  assetUrlByAdType?: Record<string, string | string[]>;
  placementAssetByAdType?: Record<string, PlacementAssetItem[]>;
  size?: string[];
  adType?: string;
}

export interface SocialPlacementsData {
  channels?: ChannelData[] | null;
}

export interface PlacementWithMetadata extends PlacementWithSelected {
  placement_id?: string | number;
  placement_code?: string;
  code?: string;
  metadata?: { aspect_ratio?: string };
}

export interface CreativeStudioProps {
  ref: React.RefObject<any>;
  currentTab?: string;
  socialPlacements?: SocialPlacementsData;
  selectedPlacementsDetailed?: PlacementWithSelected[];
  onUpdateSelectedPlacement?: (placement: PlacementWithSelected, operation: 'add' | 'remove') => void;
  onUpdateBatchPlacements?: (placements: PlacementWithSelected[], operation: 'add' | 'remove') => void;
  formValues?: FormValues;
  onSubmitAfterUpload?: () => Promise<void>;
  setHasFieldEdited?: (edited: boolean) => void;
  hasFieldEdited?: boolean;
}
