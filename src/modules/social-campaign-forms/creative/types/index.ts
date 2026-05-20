export interface PlacementObject {
  placement_id: string;
  aspect_ratio: string[];
  resolution?: string;
  label?: string;
}

export interface UnifiedCreativeCarouselProps {
  images: string[];
  imageAspectRatios?: string[];
  compact?: boolean;
  selectedPlacements: string[];
  showIndicators?: boolean;
  showCounter?: boolean;
  format?: 'IMAGE' | 'VIDEO' | 'AUDIO';
  adType?: string;
  unifiedCreativeSizes?: import('types').UnifiedCreativeSize[];
  selectedCreativeSizes?: string[];
  aspectRatioToUrls?: Record<string, string[]>;
}

export type AspectRatio = '1:1' | '4:5' | '9:16' | '16:9';

export interface CarouselError {
  message: string;
  source?: string;
}
