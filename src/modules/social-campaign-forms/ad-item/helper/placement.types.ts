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
  dspLogoUrl?: string | null;
}

/** Nested tree shape returned by some slot APIs (parallel to `ChannelData.data`). */
export type TreePlacementRow = PlacementData & {
  sizes?: unknown;
  aspectRatios?: unknown;
};

export interface DeviceTypeTreeNode {
  nodes?: TreePlacementRow[];
}

export interface AdTypeTreeNode {
  adTypeName?: string | null;
  nodes?: DeviceTypeTreeNode[];
}

export type ChannelWithPlacementTree = ChannelData & {
  nodes?: AdTypeTreeNode[];
};

/** Flat row with legacy/extra fields from some placement payloads. */
export type LegacyPlacementRow = PlacementData & {
  aspectRatios?: unknown;
  sizes?: unknown;
  metadata?: PlacementData['metadata'] | Record<string, unknown>;
};

export interface PlacementWithSelected extends PlacementData {
  isSelected?: boolean;
  channelName?: string;
  campaignObjectiveName?: string;
  adTypeName?: string;
  deviceTypeName?: string;
  platformName?: string;
  placementGroupName?: string;
  aspectRatio?: string;
  adExchange?: string[];
  metadata?: Record<string, any>;
}

export interface SocialPlacements {
  channels?: string[];
}
