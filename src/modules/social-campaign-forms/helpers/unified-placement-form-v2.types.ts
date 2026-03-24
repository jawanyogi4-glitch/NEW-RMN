export interface ChannelSelectionState {
  checked: boolean;
  indeterminate: boolean;
  totalCount: number;
}

export type GenericPlacement = {
  channelName?: string;
  placementId?: string | number;
};

export type PlacementWithSearchFields = {
  placementName?: string;
  channelName?: string | null;
  adTypeName?: string;
  platformName?: string;
  placementGroupName?: string;
};

export type ChannelDataLike = {
  channelName?: string | null;
  data?: unknown;
};

export type PlacementAssetItem = {
  placement_id?: string | number;
  asset_url?: string;
};

export type PlacementWithAspectRatio = {
  placementId?: string | number;
  placement_id?: string | number;
  metadata?: { aspect_ratio?: string };
  aspectRatio?: string;
  aspect_ratio?: string;
  dimensions?: string;
};

export interface PlacementSelectionState {
  isSelected: boolean;
  imageUrl: string | undefined;
  assetItem: PlacementAssetItem | undefined;
}

export interface EditModeChannelToggleResult {
  newGeneratePlacements: (string | number)[];
  newPlacementAssets: PlacementAssetItem[];
}

export interface EditModePlacementToggleResult {
  newGeneratePlacements: (string | number)[];
  newPlacementAssets: PlacementAssetItem[];
}

