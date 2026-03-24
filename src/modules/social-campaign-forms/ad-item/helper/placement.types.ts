export interface PlacementMetadata {
  aspect_ratio?: string;
  width?: number;
  height?: number;
}

export interface PlacementData {
  placementId: string;
  placementName: string;
  adSlotId?: string;
  dimensions?: string;
  aspectRatio?: string;
  metadata?: PlacementMetadata;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlacementGroupData {
  placementGroupName: string;
  data: PlacementData[];
}

export interface PlatformData {
  platformName: string;
  data: PlacementGroupData[];
}

export interface AdTypeData {
  adTypeName?: string | null;
  data?: PlacementData[] | null;
}

export interface CampaignObjectiveData {
  campaignObjectiveName?: string | null;
  data?: AdTypeData[] | null;
}

export interface ChannelData {
  channelName?: string | null;
  data?: CampaignObjectiveData[] | null;
  logoUrl?: string | null;
}

export interface PlacementWithSelected extends PlacementData {
  isSelected?: boolean;
  channelName?: string;
  campaignObjectiveName?: string;
  adTypeName?: string;
  platformName?: string;
  placementGroupName?: string;
  aspectRatio?: string;
  metadata?: Record<string, any>;
}

export interface SocialPlacements {
  channels?: string[];
}
