import { UnifiedCreativeSize } from 'types';

export interface AspectRatioStyle {
  width: string;
  height: string;
  aspectRatio: string;
}

export interface ContainerConstraints {
  maxWidth: number;
  maxHeight: number;
  minWidth: number;
}

const DEFAULT_CONSTRAINTS: ContainerConstraints = {
  maxWidth: 400,
  maxHeight: 600,
  minWidth: 200,
};

export const calculateContainerDimensions = (
  aspectRatio: number,
  constraints: ContainerConstraints = DEFAULT_CONSTRAINTS
): { width: number; height: number } => {
  let containerWidth = constraints.maxWidth;
  let containerHeight = containerWidth / aspectRatio;

  if (containerHeight > constraints.maxHeight) {
    containerHeight = constraints.maxHeight;
    containerWidth = containerHeight * aspectRatio;
  }

  if (containerWidth < constraints.minWidth) {
    containerWidth = constraints.minWidth;
    containerHeight = containerWidth / aspectRatio;
  }

  return { width: containerWidth, height: containerHeight };
};

export const getAspectRatioFromSize = (size: UnifiedCreativeSize): number | null => {
  if (size.width && size.height) {
    return size.width / size.height;
  }
  return null;
};

export const parseAspectRatioString = (ratio: string): number => {
  const [width, height] = ratio.split(':').map(Number);
  return width / height;
};

export const getAspectRatioStyle = (
  ratio: string,
  creativeSizes: UnifiedCreativeSize[]
): AspectRatioStyle => {
  const currentSize = creativeSizes.find(size => size.aspectRatio === ratio);

  if (currentSize) {
    const aspectRatio = getAspectRatioFromSize(currentSize);
    if (aspectRatio) {
      const { width, height } = calculateContainerDimensions(aspectRatio);
      return {
        width: `${width}px`,
        height: `${height}px`,
        aspectRatio: `${currentSize.width}/${currentSize.height}`,
      };
    }
  }

  const aspectRatio = parseAspectRatioString(ratio);
  const { width, height } = calculateContainerDimensions(aspectRatio);
  const [widthRatio, heightRatio] = ratio.split(':').map(Number);

  return {
    width: `${width}px`,
    height: `${height}px`,
    aspectRatio: `${widthRatio}/${heightRatio}`,
  };
};

export const getUniqueAspectRatios = (ratios: (string | undefined)[]): string[] => {
  return Array.from(new Set(ratios.filter(Boolean))) as string[];
};

export const filterCreativeSizesByAspectRatio = (
  sizes: UnifiedCreativeSize[],
  aspectRatio: string,
  adType?: string
): UnifiedCreativeSize[] => {
  return sizes.filter(size => {
    const matchesAspectRatio = size.aspectRatio === aspectRatio;
    const matchesAdType = !adType || size.adType === adType;
    return matchesAspectRatio && matchesAdType;
  });
};

export const extractDspCodes = (creativeSizes: UnifiedCreativeSize[]): string[] => {
  return creativeSizes.map(size => size.dspCode).filter(Boolean) as string[];
};