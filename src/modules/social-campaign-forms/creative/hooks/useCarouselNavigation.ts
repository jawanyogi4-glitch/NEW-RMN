import { useState, useCallback, useEffect } from 'react';

export interface UseCarouselNavigationProps {
  images: string[];
  initialIndex?: number;
}

export interface UseCarouselNavigationReturn {
  currentImageIndex: number;
  nextImage: () => void;
  prevImage: () => void;
  goToImage: (index: number) => void;
  setCurrentImageIndex: (index: number) => void;
}

export const useCarouselNavigation = ({
  images,
  initialIndex = 0,
}: UseCarouselNavigationProps): UseCarouselNavigationReturn => {
  const [currentImageIndex, setCurrentImageIndex] = useState(initialIndex);

  const nextImage = useCallback(() => {
    setCurrentImageIndex(prev => {
      if (!images || images.length === 0) return 0;
      return (prev + 1) % images.length;
    });
  }, [images]);

  const prevImage = useCallback(() => {
    setCurrentImageIndex(prev => {
      if (!images || images.length === 0) return 0;
      return (prev - 1 + images.length) % images.length;
    });
  }, [images]);

  const goToImage = useCallback((index: number) => {
    if (!images || images.length === 0 || index < 0 || index >= images.length) return;
    setCurrentImageIndex(index);
  }, [images]);

  useEffect(() => {
    if (!images || images.length === 0) {
      setCurrentImageIndex(0);
      return;
    }
    if (currentImageIndex >= images.length) {
      setCurrentImageIndex(0);
    }
  }, [images, currentImageIndex]);

  const imagesKey = images.join('\u0000');
  useEffect(() => {
    setCurrentImageIndex(0);
  }, [imagesKey]);

  return {
    currentImageIndex,
    nextImage,
    prevImage,
    goToImage,
    setCurrentImageIndex,
  };
};